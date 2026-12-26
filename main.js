'use strict';
/* CalcForge Lite Linux desktop shell by A.R.J. Renderer has no Node access. */
const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
let win=null, confirmedExit=false;
/* A second instance must never create its own window before quit
   lands: only the lock holder registers ready/activate handlers. */
const gotLock=app.requestSingleInstanceLock();
if(!gotLock) app.quit();
else {
 app.on('second-instance',()=>{ if(win){ if(win.isMinimized()) win.restore(); win.focus(); } });
 app.whenReady().then(create);
 app.on('activate',()=>{ if(BrowserWindow.getAllWindows().length===0) create(); });
}
ipcMain.on('arj:exit',()=>{ confirmedExit=true; app.quit(); });
function create(){
 win=new BrowserWindow({ width:440, height:880, minWidth:340, minHeight:560,
  title:'CalcForge Lite by A.R.J', backgroundColor:'#0a0a0c', autoHideMenuBar:true,
  icon:path.join(__dirname,'icon-512.png'),
  webPreferences:{ preload:path.join(__dirname,'preload.js'), contextIsolation:true,
   nodeIntegration:false, sandbox:true, webSecurity:true } });
 win.removeMenu();
 win.webContents.setWindowOpenHandler(({url})=>{ if(/^https:\/\/(github\.com\/ARJ-CODEX|arj-apps\.pages\.dev|arj-donate\.pages\.dev)(\/|$)/.test(url)) shell.openExternal(url); return {action:'deny'}; });
 /* Navigation is locked to the bundled page: any other file:// or
    remote URL is refused (no local-file traversal from the renderer). */
 const indexUrl=require('url').pathToFileURL(path.join(__dirname,'index.html')).href;
 win.webContents.on('will-navigate',(e,url)=>{ if(url!==indexUrl) e.preventDefault(); });
 /* Root close asks Stay/Exit in-app (Back law, Linux alike). If the
    page cannot answer (still loading, or app.js failed), the close
    must not be swallowed forever: quit instead of trapping the
    window. __arjRootExit returns "handled" when it shows. */
 win.on('close',(e)=>{ if(confirmedExit) return; e.preventDefault();
   win.webContents.executeJavaScript('window.__arjRootExit && window.__arjRootExit()')
    .then(shown=>{ if(shown!=="handled"){ confirmedExit=true; app.quit(); } })
    .catch(()=>{ confirmedExit=true; app.quit(); }); });
 win.on('closed',()=>{ win=null; });
 win.loadFile(path.join(__dirname,'index.html'));
}
app.on('window-all-closed',()=>app.quit());
