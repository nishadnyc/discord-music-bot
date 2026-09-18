# Discord Music Bot 🎵

[![Node.js Version](https://img.shields.io/badge/node-%3E%3D16-green)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A high-performance Discord music bot capable of playing single tracks, searching YouTube, and handling full playlists with a dynamic queue system. This project serves as a technical demonstration of asynchronous audio streaming and API integration.

## 🚀 Features

- **YouTube Integration**: Play via URL or search terms.
- **Playlist Support**: Paste a YouTube playlist link to queue all songs.
- **Queue Management**: Add multiple songs (max 100) and see what's coming up.
- **Playback Control**: Skip, loop, and stop functionality.
- **Dynamic Streaming**: Direct piping from `yt-dlp` to `ffmpeg` to Discord for low latency.
- **Optimized Connection**: Smart voice channel handling to prevent audio stuttering when adding songs.

## 🛠️ Technical Stack

- **Language**: Node.js
- **Libraries**: `discord.js`, `@discordjs/voice`
- **External Dependencies**:
  - `yt-dlp`: For extracting audio streams from YouTube.
  - `ffmpeg`: For transcoding audio to Discord's required format (S16LE, 48kHz, Stereo).

## 📁 Project Structure

```text
discord-music-bot/
├── src/
│   ├── commands/
│   │   └── index.js      # Slash command definitions and handlers
│   ├── music/
│   │   └── player.js     # Audio streaming and playback logic
│   └── utils/
│       └── youtube.js    # YouTube metadata and playlist resolution
├── .env                  # Bot token and configuration
├── main.js               # Entry point and Discord client initialization
└── package.json           # Project dependencies
```

## ⚙️ Installation & Setup

### 1. Prerequisites

Ensure you have the following installed on your system:

- **Node.js** (v16+)
- **yt-dlp** (`brew install yt-dlp` or via pip). *Note: Run `yt-dlp -U` regularly to keep extractors updated.*
- **ffmpeg** (`brew install ffmpeg` or via apt)

### 2. Environment Configuration

Create a `.env` file in the root directory:

```env
DISCORD_TOKEN=your_bot_token_here
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Run the Bot

```bash
node main.js
```

## 🕹️ Commands Reference

| Command  | Description                        | Example                     |
| :------- | :--------------------------------- | :-------------------------- |
| `/play`  | Play a song, search, or playlist   | `/play query: lofi hip hop` |
| `/queue` | List upcoming tracks               | `/queue`                    |
| `/skip`  | Move to the next song              | `/skip`                     |
| `/loop`  | Toggle repeating the current track | `/loop`                     |
| `/stop`  | Stop playback and clear queue      | `/stop`                     |
| `/leave` | Stop playback and leave channel    | `/leave`                    |
| `/help`  | Show all available commands        | `/help`                     |

## 🛠️ Development Guide

### Adding New Commands

1. Open `src/commands/index.js`.
2. Add a new `SlashCommandBuilder` to the `commands` array.
3. Create a handler function (e.g., `async function handleMyCommand(...)`).
4. Register the handler in the `handlers` export object.

### Modifying Audio Logic

Audio piping logic is located in `src/music/player.js`. You can modify `ffmpeg` arguments there to change audio quality or behavior.

### Resolving YouTube Data

To change how the bot searches or parses playlists, edit `src/utils/youtube.js`.

## ⚖️ Disclaimer

This bot is developed for **educational purposes only**. It is a technical exercise in streaming audio via Discord's voice API. The developer does not host or own any of the content streamed by the bot. Users are responsible for complying with the Terms of Service of the platforms used (e.g., YouTube).
