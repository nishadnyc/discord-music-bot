const { spawn } = require("node:child_process");
const { createAudioResource, StreamType } = require("@discordjs/voice");

function stopProcesses(state) {
  if (state.ytProcess) {
    try { state.ytProcess.kill("SIGKILL"); } catch (e) {}
    state.ytProcess = null;
  }
  if (state.ffmpegProcess) {
    try { state.ffmpegProcess.kill("SIGKILL"); } catch (e) {}
    state.ffmpegProcess = null;
  }
}

function createYouTubeAudio(query, state) {
  const isUrl = /^https?:\/\//i.test(query);
  // Only add the search prefix if it's not a URL and not already prefixed
  const source = (isUrl || query.startsWith('ytsearch')) ? query : `ytsearch1:${query}`;

  console.log(`[Player] Spawning yt-dlp for: ${source}`);
  const ytProcess = spawn("yt-dlp", [
    "--no-warnings",
    "--quiet",
    "--no-playlist",
    "--js-runtimes",
    "node",
    "-f",
    "bestaudio",
    "-o",
    "-",
    source,
  ]);

  console.log(`[Player] Spawning FFmpeg...`);
  const ffmpegProcess = spawn("ffmpeg", [
    "-hide_banner",
    "-loglevel",
    "error",
    "-i",
    "pipe:0",
    "-f",
    "s16le",
    "-ar",
    "48000",
    "-ac",
    "2",
    "pipe:1",
  ]);

  state.ytProcess = ytProcess;
  state.ffmpegProcess = ffmpegProcess;

  ytProcess.stdout.pipe(ffmpegProcess.stdin);

  ytProcess.on("error", (error) => console.error("[Player] yt-dlp error:", error));
  ffmpegProcess.on("error", (error) => console.error("[Player] FFmpeg error:", error));

  ytProcess.on("close", (code) => {
    console.log(`[Player] yt-dlp closed with code ${code}`);
    try {
      ffmpegProcess.stdin.end();
    } catch {}
  });

  return ffmpegProcess.stdout;
}

function playTrack(state, query) {
  console.log(`[Player] Attempting to play track: ${query}`);
  stopProcesses(state);
  const audioStream = createYouTubeAudio(query, state);
  const resource = createAudioResource(audioStream, {
    inputType: StreamType.Raw,
  });
  state.player.play(resource);
  console.log(`[Player] Resource sent to Discord player.`);
}

module.exports = { stopProcesses, playTrack };
