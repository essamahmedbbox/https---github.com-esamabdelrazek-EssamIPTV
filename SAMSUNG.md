# Essam IPTV on a Samsung TV

This package is for a Samsung Tizen television, including the 2018 UA43N5300 (Tizen 4.0). It is the same player as the LG app. The login still comes from `src/config.js`.

The television and the computer must be on the same home network. A guest network that blocks devices from seeing each other will not work.

## 1. Put the login in the app

Open `src/config.js` and set `server`, `username`, and `password` the same way as for the LG TV. Save the file before packing. The pack copies that file into the Samsung folder.

## 2. Turn on Developer Mode on the TV

1. Press **Smart Hub**, then open **Apps**.
2. With Apps highlighted, press **1 2 3 4 5** on the remote, quickly, one after another.
3. A Developer Mode window opens. Switch **Developer mode** to **On**.
4. Enter the IP address of this computer (the PC that will install the app). On Windows, run `ipconfig` and use the IPv4 address of the Wi-Fi or Ethernet adapter that reaches the TV.
5. Restart the television when it asks.

After the restart, the TV is ready to accept an install from that computer.

## 3. Install the Tizen SDK on the computer

The CLI installer finishes with no wizard. A finished install lives in `D:\personal\samsung`.

1. Open https://samsungtizenos.com/tools-download/ and download **Tizen SDK 10 with CLI** for Windows 64-bit (about 356 MB). Leave the Visual Studio and Visual Studio Code entries. Those are editors, and they do not install the app on the TV.
2. Run the installer and let it finish. It does not open a setup window. The SDK 10 tools still package an app for this 2018 TV. The “10” is the tool version, not the TV’s software version.
3. Open `D:\personal\samsung\package-manager\package-manager.exe`. Windows asks for administrator approval. Open **Configuration**. Set the package repository to `https://download.tizen.org/sdk/tizenstudio` and set **Distribution** to `official`. The latest row must say `Tizen_SDK_10.0`. Leave `tizen_studio_source` alone. That list stops at Tizen Studio 2.0 from 2017.
4. On the **Extension SDK** tab, install **Samsung Certificate Extension**. That add-on does not include the program. It only teaches Certificate Manager how to make a Samsung TV certificate.
5. On the **Main SDK** tab, install **Certificate Manager**. That step creates `D:\personal\samsung\tools\certificate-manager\certificate-manager.exe`. Open that file.
6. Create a **Samsung** certificate for a **TV**.
7. Give the certificate profile a name you will remember, for example `EssamIPTV`.
8. When it asks for a DUID, open Device Manager (next step), right-click the TV, and copy **DUID**. Paste that into the certificate. A certificate without this TV's DUID will not install.

## 4. Connect the TV in Device Manager

1. On the TV, open **Settings > General > Network > Network Status** (or **Network Settings**) and note the TV's IP address.
2. Open `D:\personal\samsung\tools\device-manager\bin\device-manager.exe`.
3. Click the remote-device button and add the TV's IP. The port is **26101**.
4. The TV shows a permission prompt. Allow it.
5. The TV should appear as connected. Right-click it and copy the **DUID** into the certificate if you have not already.

You can name the device `UA43N5300` in Device Manager. The install command uses that name.

## 5. Build the folder

From the project folder:

```bat
npm install
npm run pack:samsung
```

This writes `samsung\Essam IPTV\`. That folder is the Tizen app: `config.xml`, `icon.png`, and the player. Do not edit it by hand. Change `src/` and run the pack command again.

## 6. Sign and install

Open a command prompt. This install does not put `tizen` on the PATH, so call it by its full path:

`D:\personal\samsung\tools\ide\bin\tizen.bat`

Replace `EssamIPTV` with your certificate profile name, and `UA43N5300` with the name shown in Device Manager.

```bat
cd /d "D:\personal\LG\IPTV Player\samsung\Essam IPTV"
"D:\personal\samsung\tools\ide\bin\tizen.bat" package -t wgt -s EssamIPTV
"D:\personal\samsung\tools\ide\bin\tizen.bat" install -n "Essam IPTV.wgt" -t UA43N5300
```

If the package command prints a different `.wgt` file name, use that name in `tizen install`.

To open it from the computer:

```bat
"D:\personal\samsung\tools\ide\bin\tizen.bat" run -p essamiptv1.EssamIPTV -t UA43N5300
```

On the television it is listed under **Apps** as **Essam IPTV**.

## Remote

| Key | Action |
| --- | --- |
| Arrows | Move |
| OK / Enter | Select |
| Return | Back. On the home row it closes the app |
| Exit | Close the app |
| Channel up / down | Move a page, or skip 30 seconds while playing |
| Play/Pause | Pause or resume |
| Red / green / yellow / blue | Same as on the LG app (refresh, favorite, search) |
| Number keys | Jump to a row, or a channel number while playing |

## If install fails

- Developer Mode is off, or the PC IP typed on the TV is wrong. Repeat step 2.
- The certificate was created before the TV was connected, so the DUID is missing. Create the certificate again with the DUID from Device Manager.
- The TV and PC are not on the same network.
- `tizen` is not on the PATH. Call `tizen.bat` from the Tizen Studio `tools\ide\bin` folder.

Playback uses the TV's own player, the same way the LG set does. A computer browser is only for checking the layout.
