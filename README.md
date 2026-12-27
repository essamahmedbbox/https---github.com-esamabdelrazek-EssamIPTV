# IPTV Player for LG webOS

A sideloadable live TV app for an LG webOS television, aimed at a 2018 UH651V (software 05.70.45, webOS 4, Chromium 53). The packaged scripts are ES5. You put your Xtream Codes server, username, and password in one file. There is no settings screen.

Live TV is the main path: categories, channel logos, now/next guide, favorites, search, and the last channel you watched. Movies and series are included and use the same screens.

Use it only with a server and account you are allowed to access.

## What you edit

Open `src/config.js` and replace the three placeholder values:

```javascript
var IPTV_CONFIG = {
  server: "http://example.com:8080",
  username: "YOUR_USERNAME",
  password: "YOUR_PASSWORD"
};
```

`server` is the Xtream base URL, including `http://` and the port if it is not 80. Do not add `/player_api.php`. If the password contains `\` or `"`, write `\\` and `\"` inside the quotes.

Save the file, run `npm run build`, then package and install again. The build copies that file to `dist/js/config.js`. Editing `dist` directly is overwritten on the next build.

Until those placeholders are replaced, the app opens a full-screen message and does not try to play anything. That screen is what you should see in a desktop browser before you add a real login.

## Project layout

```
src/config.js            login (the only file you need to edit)
src/appinfo.json         webOS app id, icons, 1920x1080, Back key handling
src/index.html
src/css/app.css
src/js/                  ES5 application scripts
scripts/build.js         writes the packageable dist/ folder
scripts/check-es5.js     fails the build if shipped JS is not ES5
scripts/dev-server.js    desktop preview on http://127.0.0.1:8088
dist/                    created by npm run build; this is what ares-package uses
vendor/hls.light.min.js  hls.js 1.5.18 light build, downloaded on first build
```

The app id is `com.essam.iptv`.

## Desktop preview

From the project folder:

```bat
npm install
npm run dev
```

Open http://127.0.0.1:8088. With the sample config, the window shows **Add your Xtream login**.

The page is a fixed 1920×1080 stage scaled to the browser window. Saving a file under `src/` rebuilds and reloads the page.

| Key | Action |
| --- | --- |
| Arrow keys | Move |
| Enter | Select |
| Esc or Backspace | Back. Backspace still deletes text while the search box is focused. |
| F | Favorite, same as the green button |
| Page Up / Page Down | Change channel while playing. Move a page while browsing. |
| Space | Pause or resume while playing |
| Number keys | Jump to that row, or to that channel number while playing |
| Yellow button (TV) | Focus the search box |

A computer browser does not play most Xtream streams. hls.js has to download the playlist with `fetch`, and providers usually do not send CORS headers. The television plays HLS with its own player, which does not need those headers. Use the desktop window to check layout, focus, and the config message. Use the TV to watch.

## Install on the TV (Windows)

These steps match LG's Developer Mode flow for webOS TV. The UH651V must be on the same network as the PC. A guest Wi-Fi that isolates devices will not work.

### 1. LG Developer account and Developer Mode

1. Create an account at https://webostv.developer.lge.com/ if you do not already have one. The Developer Mode app asks for that email and password.
2. On the TV, open the LG Content Store, search for **Developer Mode** (publisher LG), and install it.
3. Launch **Developer Mode**. Sign in. Click **Dev Mode Status** so it turns on. The TV reboots.
4. After the reboot, open **Developer Mode** again.
5. Write down the **IP address** and the **passphrase** (6 characters, case sensitive) shown on that screen.
6. Click **Key Server** so it is ON. Leave the Developer Mode app open while you fetch the key in step 3. Leaving the app closes the key server.

The session timer is on that same screen. Renew it before it reaches zero. See [Developer Mode session](#developer-mode-session) below.

### 2. Node.js and the webOS CLI

1. Install the current **Node.js LTS** from https://nodejs.org/. On the installer, leave **Add to PATH** enabled.
2. Close any old terminal windows, then open a new **Command Prompt** or **PowerShell**.
3. Check the tools:

```bat
node -v
npm -v
```

4. Install LG's CLI:

```bat
npm install -g @webos-tools/cli
```

If that fails with a permission error, open the terminal as Administrator and run only that one command again.

5. Confirm the commands exist:

```bat
ares-package --version
ares-setup-device --version
```

A new terminal is required if Windows says the command is not recognized after a successful install.

### 3. Register the TV

The SSH user for a real TV is `prisoner`. The port is `9922`. You do not type your LG account password here.

Interactive (this is the flow in LG's CLI guide):

```bat
ares-setup-device
```

Choose **add**, then enter:

| Prompt | Value |
| --- | --- |
| Device name | `tv` |
| IP address | the address from the Developer Mode app |
| Port | `9922` |
| ssh user | `prisoner` |
| Description | `living room` (anything) |
| Set default | Yes |
| Save | Yes |

Or add it in one step. Replace the IP:

```bat
ares-setup-device --add tv --info "host=192.168.0.20" --info "port=9922" --info "username=prisoner" --info "default=true"
```

Fetch the key. The Developer Mode app must still be open with **Key Server ON**:

```bat
ares-novacom --device tv --getkey
```

When it asks for a passphrase, type the 6 characters from the TV exactly.

Check the connection:

```bat
ares-setup-device --list
ares-device --system-info --device tv
```

The second command should print model and software information. If it asks for a passphrase again, or says authentication failed, turn Key Server on and run `ares-novacom --device tv --getkey` again.

On some CLI builds the key file is saved with the passphrase still attached, and a later install says an encrypted key was found. Put the passphrase on the device record (use the real 6 characters):

```bat
ares-setup-device --modify tv --info "passphrase=ABC123"
```

### 4. Build

In the project folder (the one that contains `package.json`):

```bat
cd /d "D:\personal\LG\IPTV Player"
npm install
npm run build
```

`npm run build` writes `dist\`, downloads hls.js the first time (Apache-2.0), and refuses to finish if any shipped script contains arrow functions, `let`, `const`, `class`, `async`, or `await`.

Edit `src\config.js` with the real server, username, and password **before** this build if you want the installed app to connect. You can build once with the placeholders to confirm packaging, then edit, build, and install again.

### 5. Package, install, launch

Run these from the project folder. `--no-minify` installs the ES5 files the build just checked. The CLI's minifier rewrites scripts, and that rewrite is not what was verified for Chromium 53.

```bat
cd /d "D:\personal\LG\IPTV Player"
ares-package --no-minify -o . dist
ares-install --device tv com.essam.iptv_1.0.0_all.ipk
ares-launch --device tv com.essam.iptv
```

`ares-package` prints the ipk name. It is `com.essam.iptv_1.0.0_all.ipk` for this version. The package is created in the current folder because of `-o .`. `appinfo.json` includes `"requiredACG": []` because this app does not call Luna services, and current CLI builds warn if that field is missing.

To see that it installed:

```bat
ares-install --device tv --list
```

To close it:

```bat
ares-launch --device tv --close com.essam.iptv
```

After every config or code change:

```bat
npm run build
ares-package --no-minify -o . dist
ares-install --device tv com.essam.iptv_1.0.0_all.ipk
ares-launch --device tv com.essam.iptv
```

`ares-install` replaces the existing app.

### 6. Debug with the inspector

```bat
ares-inspect --device tv --app com.essam.iptv --open
```

Leave that command running. It launches the app with the Web Inspector attached and opens a browser when it can. If the browser does not open, copy the local URL the command prints into Chrome.

On webOS 4 the inspector protocol is old. If the current Chrome shows a blank inspector, the command output is still the right place to read the port it forwarded. The on-screen **Script error** card also appears if a file fails to parse.

Do not inspect a minified package. Package with `--no-minify` first.

### Developer Mode session

Developer Mode on this generation of TVs stays active for a limited session. The classic limit is **50 hours**, and the remaining time is shown in the Developer Mode app. Newer accounts can show a longer maximum (up to 1000 hours). Trust the timer on the TV, not a fixed number from an old screenshot.

When the timer hits zero, Developer Mode turns off. The TV removes sideloaded apps, including this one. Extend the session before that:

1. On the TV, open **Developer Mode** and use the extend control if it is on screen.
2. Or, from the PC:

```bat
ares-launch --device tv com.palmdts.devmode -p "extend=true"
```

Turn **Key Server** on if that command cannot connect. Then check the timer again in the Developer Mode app.

If the session already expired, turn Dev Mode Status on (the TV may reboot), run `ares-novacom --device tv --getkey` if installs start failing, then `ares-install` and `ares-launch` again.

`ares-extended-dev` was removed from current CLI builds. Use the `ares-launch` command above.

## Using the remote

The app is a 10-foot UI: large type, dark background, amber focus ring.

| Screen | What happens |
| --- | --- |
| Categories | Live, Movies, Series. Continue, Favorites, and Search sit above the categories. |
| List | Logos and names. Type in the search box to filter that list. |
| Player | Full-screen picture. Now/next title and times for the playing channel. OK shows or hides the guide overlay. |

- **OK** selects. On the player it toggles the info overlay, or retries after a failure.
- **Back** (key code 461) returns to the previous screen. It does not close the app. On the category screen, Back leaves to the TV Home launcher. `appinfo.json` sets `disableBackHistoryAPI` so the television delivers that key to the app.
- **Green** (or F on a keyboard) saves or removes a favorite. Favorites stay in `localStorage` on the TV.
- **Blue** on the category screen reloads categories.
- **Up / Down while playing** change channel inside the list you opened (or inside the category of the last channel, once that list has loaded). Up moves forward, Down moves back.
- **Channel Up / Channel Down** do the same when the TV actually sends them (key codes 427 and 428, and Page Up / Page Down). LG's current remote guide marks Channel +/- as not delivered to apps, so Up and Down are the controls that work on a UH651V.
- The last channel that actually starts playing is stored and shown as **Continue** on the category screen.
- Number keys jump to a row, or to a channel number while playing.
- Movies and episodes: Left and Right seek 30 seconds. Play/Pause pauses. Channel-style Up/Down moves between titles when the list has more than one.

Live playback tries, in order, the TV's native HLS player (`http://server/live/user/pass/id.m3u8`), then the `.ts` URL, then the bundled hls.js build if the native player fails. A spinner stays up while it connects. If every attempt fails, the screen says so and OK retries. A stream that drops once is reconnected once before that error is shown.

The guide calls `get_short_epg` for the highlighted channel and again for the channel that is playing. Titles that arrive as Base64 are decoded. The overlay hides after a few seconds of playback and comes back with OK, a channel change, or an error.

## How a channel is loaded

The app calls `player_api.php` with the login from `src/config.js`:

- `get_live_categories`
- `get_live_streams` (one category, or the full list for Search)
- `get_short_epg` with `limit=4` for now/next
- `get_vod_categories`, `get_vod_streams`
- `get_series_categories`, `get_series`, `get_series_info`

Picture URLs:

- Live HLS: `http://server/live/user/pass/streamId.m3u8`
- Live TS: `http://server/live/user/pass/streamId.ts`
- Movies: `http://server/movie/user/pass/streamId.ext`
- Episodes: `http://server/series/user/pass/episodeId.ext`

`ext` comes from the playlist (`mp4`, `mkv`, and so on). A `direct_source` value is used as-is when the provider sends one.

## Troubleshooting

| What you see | What to do |
| --- | --- |
| "Add your Xtream login" | Expected until `src/config.js` has a real server, username, and password. Build and install again. |
| Script error right after you edit the config | The file must stay valid JavaScript. Keep the quotes. Escape `\` and `"`. |
| `getkey` hangs or connection refused | Developer Mode app open, Key Server ON, TV and PC on the same LAN, port 9922. |
| Install says authentication failed | Run `ares-novacom --device tv --getkey` again. If the key is encrypted, set `passphrase` with `ares-setup-device --modify` as in step 3. |
| The app vanished from the TV | The Developer Mode session expired. Turn Dev Mode back on and install again. |
| Categories never load | The URL must be reachable from the TV, not only from the PC. Include the port. Login errors name `src/config.js`. |
| Desktop browser will not play video | Normal when the server does not send CORS headers. Try the same channel on the TV. |
| A channel fails on the TV | OK retries. The app already tries `.m3u8`, then `.ts`, then hls.js. Some movie files (`mkv`, `avi`) are outside what webOS 4 can decode. |
| Blank app after a package | Repackage with `ares-package --no-minify`. Then `ares-inspect`. |
| `npm` or `ares-package` is not recognized | Open a new terminal so PATH reloads. Reinstall Node and tick Add to PATH. |

## Scripts

| Command | What it does |
| --- | --- |
| `npm install` | Installs `acorn`, used only on the PC to prove the bundle is ES5. |
| `npm run build` | Writes `dist/` and runs the ES5 check. |
| `npm run dev` | Builds, serves http://127.0.0.1:8088, rebuilds when `src/` changes. |
| `npm run check` | Re-runs the ES5 check against the current `dist/`. |

hls.js is the light UMD build of version 1.5.18 from the project at https://github.com/video-dev/hls.js (Apache-2.0). It is the desktop fallback and the last live-TV attempt if the television's own HLS player fails. Workers are left off because webOS 4 is unreliable with them. `src/js/polyfills.js` supplies `Promise`, `fetch`, `Object.assign`, `Object.entries`, `Object.values`, `padStart`, `queueMicrotask`, and `AbortController` when the engine does not already have them. Chromium 53 already has the first three. It does not have `Object.entries` or `queueMicrotask`, which the hls.js fallback can touch.
