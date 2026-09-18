const { spawn, execSync } = require("node:child_process");

async function resolveQuery(query) {
  const isUrl = /^https?:\/\//i.test(query);
  if (!isUrl) {
    try {
      const title = execSync(`yt-dlp "ytsearch1:${query.trim()}" --get-title`).toString().trim();
      return [{ query: `ytsearch1:${query.trim()}`, title }];
    } catch (e) {
      throw new Error(`Could not find a match for "${query}" on YouTube.`);
    }
  }

  if (query.includes("list=")) {
    try {
      const output = execSync(`yt-dlp --flat-playlist --get-title --get-id "${query}"`).toString().trim();
      const lines = output.split("\n");
      const results = [];
      for (let i = 0; i < lines.length; i += 2) {
        const title = lines[i];
        const id = lines[i + 1];
        if (title && id) {
          results.push({ query: `https://www.youtube.com/watch?v=${id}`, title });
        }
      }
      return results;
    } catch (e) {
      throw new Error("Failed to resolve playlist. The link might be private or invalid.");
    }
  }

  try {
    const title = execSync(`yt-dlp "${query}" --get-title`).toString().trim();
    return [{ query, title }];
  } catch (e) {
    throw new Error("Invalid YouTube URL or the video is unavailable.");
  }
}

module.exports = { resolveQuery };
