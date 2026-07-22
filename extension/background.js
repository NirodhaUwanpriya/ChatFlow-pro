// background.js
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false }).catch(console.error);

chrome.runtime.onInstalled.addListener(() => {
    chrome.storage.local.set({
        chatFlowConfig: {
            hideReasoning: true,
            hideSystem: false,
            watermark: true,
            theme: 'github-dark'
        }
    });
});
