// Direct Desktop & Mobile App Launcher Generators for Windows, macOS, Linux, and Mobile
// Allows users to install and run Hansana Tours ERP as a standalone application without browser tabs.

export function downloadWindowsDesktopLauncher(appUrl: string, appName: string = 'Hansana Tours ERP') {
  const safeName = appName.replace(/\s+/g, '_');
  const fileContent = `[InternetShortcut]
URL=${appUrl}
IconIndex=0
IconFile=%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe
HotKey=0
IDList=
[{000214A0-0000-0000-C000-000000000046}]
Prop3=19,0
[InternetShortcut.W]
IconFile=%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe
`;

  const blob = new Blob([fileContent], { type: 'application/octet-stream' });
  triggerDownload(blob, `${safeName}_Launcher.url`);
}

export function downloadWindowsAppModeBat(appUrl: string, appName: string = 'Hansana Tours ERP') {
  const safeName = appName.replace(/\s+/g, '_');
  const batContent = `@echo off
title Launching ${appName} Standalone App
echo ===================================================
echo   ${appName} - Standalone Desktop Launcher
echo   Running in Native Window (No Browser URL/Tabs)
echo ===================================================
echo.
REM Try Edge App Mode first
start msedge --app="${appUrl}" 2>nul && exit
REM Try Chrome App Mode second
start chrome --app="${appUrl}" 2>nul && exit
REM Try Brave App Mode
start brave --app="${appUrl}" 2>nul && exit
REM Default to system browser
start "" "${appUrl}"
exit
`;

  const blob = new Blob([batContent], { type: 'application/x-bat' });
  triggerDownload(blob, `Install_And_Run_${safeName}_Windows.bat`);
}

export function downloadWindowsInstallerScript(appUrl: string, appName: string = 'Hansana Tours ERP') {
  const safeName = appName.replace(/\s+/g, '_');
  // Complete Windows desktop shortcut installer using PowerShell
  const psScript = `@echo off
title Installing ${appName} Desktop App...
echo ===============================================================
echo     INSTALLING ${appName} DIRECT DESKTOP APPLICATION
echo ===============================================================
echo.
echo [1/3] Creating Desktop Shortcut with Native App Mode...
set SCRIPT="%TEMP%\\CreateHansanaShortcut.vbs"
echo Set oWS = WScript.CreateObject("WScript.Shell") >> %SCRIPT%
echo sLinkFile = oWS.SpecialFolders("Desktop") ^& "\\${appName}.lnk" >> %SCRIPT%
echo Set oLink = oWS.CreateShortcut(sLinkFile) >> %SCRIPT%
echo oLink.TargetPath = "msedge.exe" >> %SCRIPT%
echo oLink.Arguments = "--app=""${appUrl}""" >> %SCRIPT%
echo oLink.Description = "${appName} Accounting & Tourism ERP" >> %SCRIPT%
echo oLink.Save >> %SCRIPT%
cscript /nologo %SCRIPT%
del %SCRIPT%

echo [2/3] Adding to Windows Start Menu Programs...
set SCRIPT2="%TEMP%\\CreateHansanaStartMenu.vbs"
echo Set oWS2 = WScript.CreateObject("WScript.Shell") >> %SCRIPT2%
echo sLinkFile2 = oWS2.SpecialFolders("Programs") ^& "\\${appName}.lnk" >> %SCRIPT2%
echo Set oLink2 = oWS2.CreateShortcut(sLinkFile2) >> %SCRIPT2%
echo oLink2.TargetPath = "msedge.exe" >> %SCRIPT2%
echo oLink2.Arguments = "--app=""${appUrl}""" >> %SCRIPT2%
echo oLink2.Description = "${appName} Accounting & Tourism ERP" >> %SCRIPT2%
echo oLink2.Save >> %SCRIPT2%
cscript /nologo %SCRIPT2%
del %SCRIPT2%

echo.
echo [3/3] Installation Complete!
echo Launching ${appName} now in standalone desktop window...
start msedge --app="${appUrl}" || start chrome --app="${appUrl}" || start "" "${appUrl}"
echo.
echo Shortcut created on your Desktop: "%USERPROFILE%\\Desktop\\${appName}.lnk"
pause
`;

  const blob = new Blob([psScript], { type: 'application/x-bat' });
  triggerDownload(blob, `Direct_Installer_${safeName}_Windows.cmd`);
}

export function downloadMacDesktopLauncher(appUrl: string, appName: string = 'Hansana Tours ERP') {
  const safeName = appName.replace(/\s+/g, '_');
  const scriptContent = `#!/bin/bash
# ===================================================
# Native macOS Standalone Desktop Launcher for ${appName}
# ===================================================
echo "Launching ${appName} in Native Standalone Window..."
if open -na "Google Chrome" --args --app="${appUrl}" 2>/dev/null; then
  exit 0
elif open -na "Microsoft Edge" --args --app="${appUrl}" 2>/dev/null; then
  exit 0
elif open -na "Brave Browser" --args --app="${appUrl}" 2>/dev/null; then
  exit 0
else
  open "${appUrl}"
fi
`;

  const blob = new Blob([scriptContent], { type: 'application/x-sh' });
  triggerDownload(blob, `Install_And_Run_${safeName}_macOS.command`);
}

export function downloadLinuxDesktopEntry(appUrl: string, appName: string = 'Hansana Tours ERP') {
  const safeName = appName.replace(/\s+/g, '-').toLowerCase();
  // FreeDesktop Standard .desktop specification for Ubuntu, Debian, Fedora, Arch, Mint
  const desktopEntry = `[Desktop Entry]
Version=1.0
Type=Application
Name=${appName}
Comment=Accounting, Invoicing and Tourism ERP System
Exec=sh -c "google-chrome --app='${appUrl}' || chromium --app='${appUrl}' || chromium-browser --app='${appUrl}' || xdg-open '${appUrl}'"
Icon=application-default-icon
Terminal=false
Categories=Office;Finance;Accounting;
StartupWMClass=hansana-tours
`;

  const blob = new Blob([desktopEntry], { type: 'application/x-desktop' });
  triggerDownload(blob, `${safeName}.desktop`);
}

export function downloadLinuxShellLauncher(appUrl: string, appName: string = 'Hansana Tours ERP') {
  const safeName = appName.replace(/\s+/g, '_');
  const scriptContent = `#!/bin/bash
# ===============================================================
# Linux Standalone Launcher & Desktop Installer for ${appName}
# ===============================================================
echo "Starting ${appName} in Standalone Window..."
APP_DIR="$HOME/.local/share/applications"
mkdir -p "$APP_DIR"

# Install .desktop file into user application menu
cat << 'EOF' > "$APP_DIR/hansana-tours.desktop"
[Desktop Entry]
Version=1.0
Type=Application
Name=${appName}
Comment=${appName} Standalone Accounting & Tourism System
Exec=sh -c "google-chrome --app='${appUrl}' || chromium --app='${appUrl}' || chromium-browser --app='${appUrl}' || xdg-open '${appUrl}'"
Icon=utilities-terminal
Terminal=false
Categories=Office;Finance;
StartupWMClass=hansana-tours
EOF

chmod +x "$APP_DIR/hansana-tours.desktop"
echo "Registered in your Linux Applications Menu ($APP_DIR/hansana-tours.desktop)."

# Launch standalone window now
if which google-chrome >/dev/null 2>&1; then
  google-chrome --app="${appUrl}" &
elif which chromium >/dev/null 2>&1; then
  chromium --app="${appUrl}" &
elif which chromium-browser >/dev/null 2>&1; then
  chromium-browser --app="${appUrl}" &
else
  xdg-open "${appUrl}" &
fi
exit 0
`;

  const blob = new Blob([scriptContent], { type: 'application/x-sh' });
  triggerDownload(blob, `Install_${safeName}_Linux.sh`);
}

export function downloadStandaloneHtmlApp(appUrl: string, appName: string = 'Hansana Tours ERP') {
  const safeName = appName.replace(/\s+/g, '_');
  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${appName} - Standalone Desktop Web App</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body, html { margin: 0; padding: 0; height: 100%; overflow: hidden; background: #090d16; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    iframe { width: 100%; height: 100%; border: none; }
    .loader { position: fixed; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; color: white; background: #090d16; z-index: 10; transition: opacity 0.4s; }
    .spinner { width: 44px; height: 44px; border: 4px solid #1e293b; border-top-color: #10b981; border-radius: 50%; animation: spin 1s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
  </style>
</head>
<body>
  <div id="loader" class="loader">
    <div class="spinner"></div>
    <h2 style="margin-top: 20px; font-size: 19px; font-weight: 700; color: #34d399; letter-spacing: -0.02em;">${appName}</h2>
    <p style="color: #94a3b8; font-size: 13px;">Launching Standalone Accounting & Tourism ERP...</p>
  </div>
  <iframe id="app-frame" src="${appUrl}" onload="document.getElementById('loader').style.display='none'"></iframe>
  <script>
    // If framed embedding is restricted, break out cleanly
    setTimeout(function() {
      try {
        var frame = document.getElementById('app-frame');
        if (!frame || !frame.contentWindow) {
          window.location.replace("${appUrl}");
        }
      } catch(e) {
        window.location.replace("${appUrl}");
      }
    }, 2000);
  </script>
</body>
</html>`;

  const blob = new Blob([htmlContent], { type: 'text/html' });
  triggerDownload(blob, `${safeName}_Standalone_Desktop.html`);
}

/**
 * Instantly launches the application in a standalone, frameless popup window
 * without browser tabs or address bar - works right inside any browser!
 */
export function launchInStandaloneWindow(appUrl: string, title: string = 'Hansana Tours') {
  const width = Math.min(window.screen.availWidth - 80, 1440);
  const height = Math.min(window.screen.availHeight - 80, 960);
  const left = Math.max(0, (window.screen.availWidth - width) / 2);
  const top = Math.max(0, (window.screen.availHeight - height) / 2);

  const features = [
    `width=${width}`,
    `height=${height}`,
    `left=${left}`,
    `top=${top}`,
    'popup=yes',
    'menubar=no',
    'toolbar=no',
    'location=no',
    'status=no',
    'scrollbars=yes',
    'resizable=yes'
  ].join(',');

  const popup = window.open(appUrl, `Standalone_${title.replace(/\s+/g, '_')}`, features);
  if (!popup || popup.closed || typeof popup.closed === 'undefined') {
    // Popup was blocked, redirect in new top-level tab
    window.open(appUrl, '_blank');
  } else {
    popup.focus();
  }
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
