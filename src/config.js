/* ============================================================
 * IPTV CONFIG — the only place the login lives.
 * There is no settings screen. Edit the three values below.
 *
 * server
 *   Xtream base URL. Include a port only when it is not 80.
 *   Do not add /player_api.php. Example: http://tv.example.com:8080
 * username
 *   Your Xtream username.
 * password
 *   Your Xtream password.
 *   If the password contains \ or ", write \\ and \" inside the quotes.
 *
 * ares-novacom --device Essam --getkey
 *  ares-install --device Essam com.essam.iptv_1.0.0_all.ipk
 *  ares-launch --device Essam com.essam.iptv
 * 
 * 
 * Save the file, then run:  npm run build
 * Package dist/ again and reinstall. See the README.
 * ============================================================ */

var IPTV_CONFIG = {
  server: "http://ms.starnv.com",
  username: "6543899753",
  password: "0975379963"
};
