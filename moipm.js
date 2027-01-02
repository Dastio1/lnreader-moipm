"use strict";
Object.defineProperty(exports, "__esModule", { value: true });

var fetchLib = require("@libs/fetch");
var novelStatusLib = require("@libs/novelStatus");

var ORIGIN_SITE = "https://mysteriesofimmortalpuppetmaster.github.io/";
var DATA_SITE = "https://raw.githubusercontent.com/Dastio1/lnreader-moipm/main/";
var COVER = ORIGIN_SITE + "cover50.webp";
var NOVEL_PATH = "moipm";
var NOVEL_NAME = "Mysteries Of Immortal Puppet Master";
var SUMMARY = [
  "In the heart of the volcano, the remnants left behind by the sages yearned for their successors.",
  "Risking her life, his mother obtained the Immortal Palace Seal, handing it to Ning Zhuo before her passing.",
  "With this seal grasped firmly, he could inscribe a heart seal and command the creation of puppets.",
  "While ordinary individuals struggled under the weight of just controlling a few, Ning Zhuo effortlessly commanded tens of thousands with a single gesture.",
  '"Mother, I will fulfill your wishes and obtain the Immortal Palace!" he vowed.',
  "Immortal Puppets; capable of spiritual secrets; their work skillful and rational. A new realm is opened up, and things are in sync with the heavens. The ancient bell echoes the laws. The moon dances under the clear light. Embodied with myriad strengths, who in this world dares oppose?"
].join("\n\n");

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatInline(text) {
  return escapeHtml(text)
    .replace(/\*([^\s*](?:[^*\n]*?[^\s*])?)\*/g, "<em>$1</em>")
    .replace(/\[\^(\d+)\]/g, "<sup>[$1]</sup>");
}

function textToHtml(raw) {
  var normalized = raw.replace(/\r\n/g, "\n").trim();
  if (!normalized) {
    throw new Error("Empty chapter content");
  }
  var blocks = normalized.split(/\n{2,}/);
  var out = [];
  for (var i = 0; i < blocks.length; i++) {
    var block = blocks[i].trim();
    if (!block) continue;
    if (/^\*\*\*$/.test(block)) {
      out.push("<hr/>");
      continue;
    }
    if (/^Notes:\s*$/i.test(block)) {
      out.push("<hr/><h3>Notes</h3>");
      continue;
    }
    var lines = block.split("\n").map(function (line) {
      return formatInline(line.trim());
    });
    out.push("<p>" + lines.join("<br/>") + "</p>");
  }
  return out.join("\n");
}

function parseChapterNumber(filename, fallbackIndex) {
  var base = String(filename || "").replace(/\.txt$/i, "");
  var num = parseFloat(base);
  return isNaN(num) ? fallbackIndex : num;
}

function MOIPMPlugin() {
  this.id = "moipm-github";
  this.name = "MOIPM (GitHub TL)";
  this.icon = "ppt1.webp";
  this.site = ORIGIN_SITE;
  this.version = "1.3.0";
}

MOIPMPlugin.prototype.popularNovels = function (pageNo) {
  if (pageNo > 1) {
    return Promise.resolve([]);
  }
  return Promise.resolve([
    {
      name: NOVEL_NAME,
      path: NOVEL_PATH,
      cover: COVER,
    },
  ]);
};

MOIPMPlugin.prototype.searchNovels = function (searchTerm, pageNo) {
  if (pageNo > 1) {
    return Promise.resolve([]);
  }
  var q = String(searchTerm || "").trim().toLowerCase();
  var haystack =
    "mysteries of immortal puppet master moipm advent of immortal truth xian gong kaiwu gu zhen ren 仙工开物 蛊真人 polished";
  if (!q || haystack.indexOf(q) !== -1) {
    return Promise.resolve([
      {
        name: NOVEL_NAME,
        path: NOVEL_PATH,
        cover: COVER,
      },
    ]);
  }
  return Promise.resolve([]);
};

MOIPMPlugin.prototype.parseNovel = function (novelPath) {
  return fetchLib.fetchApi(DATA_SITE + "chapters.json").then(function (res) {
    if (!res.ok) {
      throw new Error("Failed to load chapters.json (HTTP " + res.status + ")");
    }
    return res.json();
  }).then(function (list) {
    var chapters = list.map(function (item, idx) {
      var cleanTitle = String(item.title || ("Chapter " + (idx + 1)))
        .replace(/\[\^\d+\]/g, "")
        .trim();
      return {
        name: cleanTitle,
        path: "chapters/" + encodeURIComponent(item.filename),
        chapterNumber: parseChapterNumber(item.filename, idx + 1),
      };
    });
    return {
      path: novelPath || NOVEL_PATH,
      name: NOVEL_NAME,
      author: "Gu Zhen Ren (蛊真人)",
      cover: COVER,
      genres: "Xianxia, Mystery, Action, Fantasy, Martial Arts, Adventure",
      status:
        (novelStatusLib && novelStatusLib.NovelStatus && novelStatusLib.NovelStatus.Ongoing) ||
        "Ongoing",
      summary: SUMMARY,
      chapters: chapters,
    };
  });
};

MOIPMPlugin.prototype.parseChapter = function (chapterPath) {
  var url = /^https?:\/\//i.test(chapterPath) ? chapterPath : DATA_SITE + chapterPath;
  return fetchLib.fetchApi(url).then(function (res) {
    if (!res.ok) {
      throw new Error("Failed to load chapter (HTTP " + res.status + ")");
    }
    return res.text();
  }).then(function (text) {
    return textToHtml(text);
  });
};

MOIPMPlugin.prototype.resolveUrl = function (path, isNovel) {
  if (isNovel || path === NOVEL_PATH) {
    return ORIGIN_SITE;
  }
  var slug = decodeURIComponent(String(path || ""))
    .replace(/^chapters\//, "")
    .replace(/\.txt$/i, "");
  return ORIGIN_SITE + "read/" + encodeURIComponent(slug) + "/";
};

exports.default = new MOIPMPlugin();
