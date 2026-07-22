// popup.js
document.addEventListener('DOMContentLoaded', () => {
    // 1. Tab Navigation Logic (Removed inline HTML handlers for CSP compliance)
    const switchTab = (tabId) => {
        const contents = ['main', 'custom', 'smart', 'workflows'];
        contents.forEach(id => {
            const contentEl = document.getElementById(`content-${id}`);
            if (contentEl) contentEl.classList.add('hidden');
            
            const tabEl = document.getElementById(`tab-${id}`);
            if (tabEl) {
                tabEl.classList.remove('bg-secondary-container', 'text-on-secondary-container');
                tabEl.classList.add('text-on-surface-variant');
                const icon = tabEl.querySelector('.material-symbols-outlined');
                if (icon) icon.style.fontVariationSettings = "'FILL' 0";
            }
        });

        const activeContent = document.getElementById(`content-${tabId}`);
        if (activeContent) activeContent.classList.remove('hidden');

        const activeTab = document.getElementById(`tab-${tabId}`);
        if (activeTab) {
            activeTab.classList.remove('text-on-surface-variant');
            activeTab.classList.add('bg-secondary-container', 'text-on-secondary-container');
            const icon = activeTab.querySelector('.material-symbols-outlined');
            if (icon) icon.style.fontVariationSettings = "'FILL' 1";
        }
    };

    ['main', 'custom', 'smart', 'workflows'].forEach(id => {
        const tabBtn = document.getElementById(`tab-${id}`);
        if(tabBtn) tabBtn.addEventListener('click', () => switchTab(id));
    });

    // 2. Export & Storage State
    let config = {
        hideReasoning: true,
        hideSystem: false,
        watermark: true
    };

    const progressBar = document.getElementById('progress-footer');
    
    // Load persisted settings
    chrome.storage.local.get(['chatFlowConfig'], (res) => {
        if (res.chatFlowConfig) {
            config = { ...config, ...res.chatFlowConfig };
            const hideReasToggle = document.getElementById('hideReasoning');
            if(hideReasToggle) hideReasToggle.checked = config.hideReasoning;
        }
    });

    // Save toggle changes
    document.getElementById('hideReasoning')?.addEventListener('change', (e) => {
        config.hideReasoning = e.target.checked;
        chrome.storage.local.set({ chatFlowConfig: config });
    });

    // 3. Execution Pipeline
    const executeExport = async (format) => {
        if (progressBar) progressBar.classList.remove('hidden');
        
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (!tab || !tab.url.startsWith('http')) {
                alert('Please navigate to a supported AI chat interface.');
                if (progressBar) progressBar.classList.add('hidden');
                return;
            }

            // Inject the content script extractor
            await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                files: ['content.js']
            });

            // Trigger extraction
            chrome.tabs.sendMessage(tab.id, { action: "extract_chat" }, (response) => {
                if (response && response.success) {
                    window.ChatExporter.export(format, response.messages, config);
                } else {
                    alert('Extraction failed or no messages detected on page.');
                }
                setTimeout(() => { if (progressBar) progressBar.classList.add('hidden'); }, 800);
            });
        } catch (err) {
            console.error("Export execution error:", err);
            alert("Export failed: " + err.message);
            if (progressBar) progressBar.classList.add('hidden');
        }
    };

    // 4. UI Bindings for Action Buttons
    document.querySelectorAll('.export-formats > div').forEach(btn => {
        btn.addEventListener('click', () => {
            const format = btn.querySelector('span.font-label-md').innerText.trim();
            executeExport(format);
        });
    });

    const quickExportBtn = document.getElementById('quick-export-btn');
    if (quickExportBtn) {
        quickExportBtn.addEventListener('click', () => executeExport('PDF'));
    }
});
