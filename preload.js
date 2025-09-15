const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
	sendPrompt: async (text) => {
		// returns result from main (object { ok: true/false, method, ... } or throws)
		return await ipcRenderer.invoke('send-prompt', text);
	},
	openChat: async () => {
		return await ipcRenderer.invoke('open-chat');
	}
});

