'use strict';
/* CalcForge Lite Linux desktop shell by A.R.J. Renderer has no Node access. */
const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
let win=null, confirmedExit=false;
if(!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance',()=>{ if(win){ if(win.isMinimized()) win.restore(); win.focus(); } });
ipcMain.on('arj:exit',()=>{ confirmedExit=true; app.quit(); });
function create(){
 win=new BrowserWindow({ width:440, height:880, minWidth:340, minHeight:560,
  title:'CalcForge Lite by A.R.J', backgroundColor:'#0a0a0c', autoHideMenuBar:true,
  icon:path.join(__dirname,'icon-512.png'),
  webPreferences:{ preload:path.join(__dirname,'preload.js'), contextIsolation:true,
   nodeIntegration:false, sandbox:true, webSecurity:true } });
 win.removeMenu();
 win.webContents.setWindowOpenHandler(({url})=>{ if(/^https:\/\//.test(url)) shell.openExternal(url); return {action:'deny'}; });
 win.webContents.on('will-navigate',(e,url)=>{ if(!url.startsWith('file://')) e.preventDefault(); });
 /* Root close asks Stay/Exit in-app (Back law, Linux alike). */
 win.on('close',(e)=>{ if(confirmedExit) return; e.preventDefault();
   win.webContents.executeJavaScript('window.__arjRootExit && window.__arjRootExit()').catch(()=>{ confirmedExit=true; app.quit(); }); });
 win.on('closed',()=>{ win=null; });
 win.loadFile(path.join(__dirname,'index.html'));
}
app.whenReady().then(create);
app.on('window-all-closed',()=>app.quit());
app.on('activate',()=>{ if(BrowserWindow.getAllWindows().length===0) create(); });
