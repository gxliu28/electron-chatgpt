// main.js
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

const COOKIE_DIR = path.join(__dirname, 'user_data');
const COOKIE_PATH = path.join(COOKIE_DIR, 'cookies.json');
let mainWindow;

async function injectCookies(ses) {
	if (fs.existsSync(COOKIE_PATH)) {
		console.log('Found cookies.json, injecting cookies...');
		const cookies = JSON.parse(fs.readFileSync(COOKIE_PATH, 'utf-8'));
		for (const cookie of cookies) {
			try {
				if (!cookie.url) {
					cookie.url =
						(cookie.secure ? 'https://' : 'http://') +
						(cookie.domain ? cookie.domain.replace(/^\./, '') : 'chat.openai.com') +
						(cookie.path || '/');
				}
				await ses.cookies.set(cookie);
			} catch (err) {
				console.warn('Skipped cookie', cookie.name, err.message);
			}
		}
		console.log('Cookies injected into session (if any).');
	} else {
		console.log('No cookies.json found, starting fresh login');
	}
}

async function createWindow() {
	console.log('Creating BrowserWindow...');
	mainWindow = new BrowserWindow({
		width: 1200,
		height: 800,
		show: true, // 明示的に表示
		webPreferences: {
			nodeIntegration: false,
			contextIsolation: true,
		},
	});
	console.log('BrowserWindow created');

	const ses = mainWindow.webContents.session;

	// user_data フォルダがなければ作成
	if (!fs.existsSync(COOKIE_DIR)) {
		fs.mkdirSync(COOKIE_DIR, { recursive: true });
		console.log('Created user_data directory at', COOKIE_DIR);
	}

	// Cookie をセッションに注入
	await injectCookies(ses);

	// ChatGPT を開く
	console.log('Loading ChatGPT...');
	await mainWindow.loadURL('https://chat.openai.com');
	console.log('ChatGPT loaded');

	// ページ読み込み完了ごとに Cookie を保存
	mainWindow.webContents.on('did-finish-load', async () => {
		try {
			const cookies = await ses.cookies.get({});
			fs.writeFileSync(COOKIE_PATH, JSON.stringify(cookies, null, 2));
			console.log('Cookies saved at', COOKIE_PATH);
		} catch (err) {
			console.error('Failed to save cookies:', err);
		}
	});

	mainWindow.on('closed', () => {
		console.log('Main window closed');
		mainWindow = null;
	});
}

app.on('ready', () => {
	console.log('Electron app is ready');
	createWindow();
});

app.on('window-all-closed', () => {
	console.log('All windows closed');
	if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
	console.log('App activated');
	if (mainWindow === null) createWindow();
});

