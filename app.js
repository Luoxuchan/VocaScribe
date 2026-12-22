// VocaScribe 版本号
const VOCASCRIBE_VERSION = '1018';
const THEME_STORAGE_KEY = 'vocaScribeTheme';
let draggingElement = null;

const THEME_LABELS = { auto: '自动', dark: '深色', light: '浅色' };
let themeMediaListenerBound = false;

function getSystemTheme() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getThemeMode() {
    const mode = document.documentElement.getAttribute('data-theme-mode');
    if (mode === 'auto' || mode === 'dark' || mode === 'light') return mode;
    try {
        const saved = localStorage.getItem(THEME_STORAGE_KEY);
        if (saved === 'auto' || saved === 'dark' || saved === 'light') return saved;
    } catch (e) {}
    return 'auto';
}

function getTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function applyThemeMode(mode, persist = true) {
    const normalized = mode === 'dark' ? 'dark' : (mode === 'light' ? 'light' : 'auto');
    const effective = normalized === 'auto' ? getSystemTheme() : normalized;
    document.documentElement.setAttribute('data-theme-mode', normalized);
    document.documentElement.setAttribute('data-theme', effective);
    const toggleBtn = document.getElementById('themeToggleBtn');
    if (toggleBtn) {
        toggleBtn.textContent = `主题：${THEME_LABELS[normalized]}`;
        toggleBtn.setAttribute('aria-label', `当前主题：${THEME_LABELS[normalized]}，点击切换`);
        toggleBtn.title = normalized === 'auto' ? `跟随系统（当前：${THEME_LABELS[effective]}）` : `当前：${THEME_LABELS[normalized]}`;
    }
    if (persist) {
        try {
            localStorage.setItem(THEME_STORAGE_KEY, normalized);
        } catch (e) {}
    }
}

function applyTheme(theme, persist = true) {
    applyThemeMode(theme, persist);
}

function toggleTheme() {
    const mode = getThemeMode();
    const systemTheme = getSystemTheme();
    if (mode === 'auto') {
        applyThemeMode(systemTheme === 'dark' ? 'light' : 'dark');
    } else if (mode !== systemTheme) {
        applyThemeMode(systemTheme);
    } else {
        applyThemeMode('auto');
    }
}

function initTheme() {
    const mode = getThemeMode();
    applyThemeMode(mode, false);
    if (!themeMediaListenerBound && window.matchMedia) {
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        const handleChange = function () {
            if (getThemeMode() === 'auto') {
                applyThemeMode('auto', false);
            }
        };
        if (mediaQuery.addEventListener) {
            mediaQuery.addEventListener('change', handleChange);
        } else if (mediaQuery.addListener) {
            mediaQuery.addListener(handleChange);
        }
        themeMediaListenerBound = true;
    }
}

function toggleAlbumReleaseDate() {
    const albumName = document.getElementById('albumName').value;
    const albumReleaseDateGroup = document.getElementById('albumReleaseDateGroup');
    const otherAlbumsList = document.getElementById('otherAlbumsList');
    const addOtherAlbumGroup = document.getElementById('addOtherAlbumGroup');
    
    if (albumName.trim()) {
        albumReleaseDateGroup.style.display = 'block';
        otherAlbumsList.style.display = 'block';
        addOtherAlbumGroup.style.display = 'block';
    } else {
        albumReleaseDateGroup.style.display = 'none';
        otherAlbumsList.style.display = 'none';
        addOtherAlbumGroup.style.display = 'none';
    }
}

let otherAlbumItemId = 0;

function addOtherAlbumItem() {
    const list = document.getElementById('otherAlbumsList');
    const itemId = otherAlbumItemId++;
    
    const item = document.createElement('div');
    item.className = 'other-submission-item';
    item.draggable = true;
    item.dataset.itemId = itemId;
    
    item.innerHTML = `
        <span class="drag-handle">☰</span>
        <div class="other-submission-content">
            <div class="other-submission-row">
                <div class="form-group" style="margin-bottom: 0; flex: 1;">
                    <input type="text" placeholder="专辑名" data-field="albumName">
                </div>
                <label class="checkbox-label" style="margin-left: 10px;">
                    <input type="checkbox" data-field="albumLj">
                    <span>日文文本</span>
                </label>
            </div>
        </div>
        <button type="button" class="btn-remove" onclick="removeOtherAlbumItem(${itemId})">×</button>
    `;
    
    list.appendChild(item);
    
    item.addEventListener('dragstart', handleDragStart);
    item.addEventListener('dragend', handleDragEnd);
    item.addEventListener('dragover', handleAlbumDragOver);
    item.addEventListener('drop', handleAlbumDrop);
}

function removeOtherAlbumItem(itemId) {
    const item = document.querySelector(`#otherAlbumsList .other-submission-item[data-item-id="${itemId}"]`);
    if (item) {
        item.remove();
    }
}

function handleAlbumDragOver(e) {
    e.preventDefault();
}

function handleAlbumDrop(e) {
    e.preventDefault();
    const draggingItem = draggingElement;
    const list = document.getElementById('otherAlbumsList');
    
    if (draggingItem && this !== draggingItem && draggingItem.parentNode === list) {
        const items = [...list.querySelectorAll('.other-submission-item')];
        const draggingIndex = items.indexOf(draggingItem);
        const targetIndex = items.indexOf(this);
        
        if (draggingIndex < targetIndex) {
            this.parentNode.insertBefore(draggingItem, this.nextSibling);
        } else {
            this.parentNode.insertBefore(draggingItem, this);
        }
    }
}

function getOtherAlbumsData() {
    const items = document.querySelectorAll('#otherAlbumsList .other-submission-item');
    const albums = [];
    items.forEach(item => {
        const name = item.querySelector('[data-field="albumName"]')?.value || '';
        const lj = item.querySelector('[data-field="albumLj"]')?.checked || false;
        albums.push({ name, lj });
    });
    return albums;
}

function formatAlbumList(albums, includePrimary = true) {
    if (!albums || albums.length === 0) {
        return '';
    }
    
    const formattedAlbums = albums.map(album => {
        const nameDisplay = applyLjTemplate(album.name, album.lj);
        return `《'''${nameDisplay}'''》`;
    });
    
    if (formattedAlbums.length === 1) {
        return formattedAlbums[0];
    } else if (formattedAlbums.length === 2) {
        return `${formattedAlbums[0]}和${formattedAlbums[1]}`;
    } else {
        const lastAlbum = formattedAlbums.pop();
        return `${formattedAlbums.join('、')}和${lastAlbum}`;
    }
}

function isRawProducerMarkup(source) {
    const value = (source || '').trim();
    if (!value) return false;
    return /\[\[|\]\]|\{\{|\}\}|<[^>]+>|'{2,}|\[(?:https?:)?\/\//i.test(value);
}

function formatProducerLink(name, entryName, lj, dead) {
    const trimmedName = (name || '').trim();
    if (!trimmedName) return '';
    let link;
    if (isRawProducerMarkup(trimmedName)) {
        link = trimmedName;
    } else {
        const trimmedEntry = (entryName || '').trim();
        if (lj) {
            link = trimmedEntry ? `[[${trimmedEntry}|${applyLjTemplate(trimmedName, true)}]]` : applyLjTemplate(`[[${trimmedName}]]`, true);
        } else {
            link = trimmedEntry ? `[[${trimmedEntry}|${trimmedName}]]` : `[[${trimmedName}]]`;
        }
    }
    if (dead) {
        link = `{{dead|${link}}}`;
    }
    return link;
}

function joinChineseNameList(items) {
    return (items || []).filter(Boolean).join('、');
}

function splitVocalistNames(name) {
    return (name || '').split(/[、,，]/).map(n => n.trim()).filter(n => n);
}

const VOCALIST_DISPLAY_ALIASES = {
    'Megpoid': 'GUMI'
};

function isNewTypeEngine(engine) {
    return (engine || '').trim() === 'New Type';
}

function getVocalistDisplayTokenName(name, engine) {
    const trimmed = (name || '').trim();
    if (!trimmed) return '';
    const aliased = VOCALIST_DISPLAY_ALIASES[trimmed] || trimmed;
    if (isNewTypeEngine(engine) && !/\s+NT$/i.test(aliased)) {
        return `${aliased} NT`;
    }
    return aliased;
}

function getVocalistBaseDisplayTokenName(name, engine) {
    const trimmed = (name || '').trim();
    if (!trimmed) return '';
    const baseName = isNewTypeEngine(engine) ? trimmed.replace(/\s+NT$/i, '').trim() : trimmed;
    return VOCALIST_DISPLAY_ALIASES[baseName] || baseName;
}

function getVocalistCategoryTokenName(name, engine) {
    const trimmed = (name || '').trim();
    if (!trimmed) return '';
    if (isNewTypeEngine(engine)) {
        return trimmed.replace(/\s+NT$/i, '').trim();
    }
    return trimmed;
}

function formatVocalistLinkMarkup(name, engine) {
    const trimmed = (name || '').trim();
    if (!trimmed) return '';
    const displayName = getVocalistDisplayTokenName(trimmed, engine);
    const alias = VOCALIST_DISPLAY_ALIASES[trimmed];
    if (alias) {
        return `[[${trimmed}|${displayName}]]`;
    }
    return `[[${displayName}]]`;
}

function formatVocalistBaseLinkMarkup(name, engine) {
    const trimmed = (name || '').trim();
    if (!trimmed) return '';
    const sourceName = isNewTypeEngine(engine) ? trimmed.replace(/\s+NT$/i, '').trim() : trimmed;
    const baseDisplayName = getVocalistBaseDisplayTokenName(trimmed, engine);
    const alias = VOCALIST_DISPLAY_ALIASES[sourceName];
    if (alias) {
        return `[[${sourceName}|${baseDisplayName}]]`;
    }
    return `[[${baseDisplayName}]]`;
}

function formatVocalistListDisplayName(vocalist) {
    const names = splitVocalistNames(vocalist.name).map(name => getVocalistDisplayTokenName(name, vocalist.engine));
    return joinChineseNameList(names);
}

// 简介正文：New Type 使用“初音未来 NT”的写法
function formatVocalistNamesDisplay(vocalistData) {
    const tokens = [];
    (vocalistData || []).forEach(vocalist => {
        splitVocalistNames(vocalist.name).forEach(name => {
            const link = formatVocalistLinkMarkup(name, vocalist.engine);
            const allowLj = vocalist.lj && !getVocalistPreset(vocalist.name);
            tokens.push(allowLj ? applyLjTemplate(link, true) : link);
        });
    });
    return joinChineseNameList(tokens);
}

// Songbox 等非简介位置：New Type 仍使用基础歌姬名（如“初音未来”）
function formatVocalistNamesSongboxDisplay(vocalistData) {
    const tokens = [];
    (vocalistData || []).forEach(vocalist => {
        splitVocalistNames(vocalist.name).forEach(name => {
            const link = formatVocalistBaseLinkMarkup(name, vocalist.engine);
            const allowLj = vocalist.lj && !getVocalistPreset(vocalist.name);
            tokens.push(allowLj ? applyLjTemplate(link, true) : link);
        });
    });
    return joinChineseNameList(tokens);
}

function formatVocalistNamesPlain(vocalistData) {
    const tokens = [];
    (vocalistData || []).forEach(vocalist => {
        splitVocalistNames(vocalist.name).forEach(name => {
            const displayName = getVocalistBaseDisplayTokenName(name, vocalist.engine);
            const allowLj = vocalist.lj && !getVocalistPreset(vocalist.name);
            tokens.push(allowLj ? applyLjTemplate(displayName, true) : displayName);
        });
    });
    return joinChineseNameList(tokens);
}

function formatExtraSections(sections, position) {
    const blocks = (sections || []).filter(s => s.title && s.position === position).map(s => {
        const title = s.title.trim();
        const content = (s.content || '').trim();
        return content ? `== ${title} ==\n${content}` : `== ${title} ==`;
    });
    return blocks.length ? `\n${blocks.join('\n\n')}\n` : '';
}

let producerItemId = 0;
let extraSectionItemId = 0;

function initProducerList() {
    const list = document.getElementById('producerList');
    if (list) list.innerHTML = '';
}

function toggleProducerEntryNameField() {
    const checkbox = document.getElementById('producerEntryNameDifferent');
    const group = document.getElementById('producerEntryNameGroup');
    if (!group) return;
    group.style.display = checkbox && checkbox.checked ? 'block' : 'none';
}

function toggleProducerItemEntryField(item) {
    if (!item) return;
    const checkbox = item.querySelector('[data-field="producerEntryNameDifferent"]');
    const entryField = item.querySelector('.producer-entry-field');
    if (entryField) {
        entryField.style.display = checkbox && checkbox.checked ? 'block' : 'none';
    }
}

function addProducerItem(producer = {}) {
    const list = document.getElementById('producerList');
    if (!list) return;
    const itemId = producerItemId++;
    const item = document.createElement('div');
    item.className = 'producer-item';
    item.draggable = true;
    item.dataset.itemId = itemId;
    item.innerHTML = `
        <div class="producer-item-header">
            <span class="drag-handle" title="拖动调整顺序">☰</span>
            <div class="producer-item-fields">
                <div class="producer-field producer-name-field">
                    <input type="text" class="producer-name" placeholder="合作P主名" data-field="producerName" aria-label="合作P主名">
                </div>
                <div class="producer-field producer-entry-field" style="display: none;">
                    <input type="text" class="producer-entry-name" placeholder="条目名" data-field="producerEntryName" aria-label="合作P主条目名">
                </div>
            </div>
            <button type="button" class="btn-remove" onclick="removeProducerItem(${itemId})">×</button>
        </div>
        <div class="producer-options">
            <label class="checkbox-label">
                <input type="checkbox" data-field="producerLj" checked>
                <span>日文文本</span>
            </label>
            <label class="checkbox-label">
                <input type="checkbox" data-field="producerDead">
                <span class="death-mark">示亡</span>
            </label>
            <label class="checkbox-label">
                <input type="checkbox" data-field="producerEntryNameDifferent">
                <span>条目名不同</span>
            </label>
        </div>
    `;
    list.appendChild(item);
    item.querySelector('[data-field="producerName"]').value = producer.name || '';
    item.querySelector('[data-field="producerEntryName"]').value = producer.entryName || '';
    item.querySelector('[data-field="producerLj"]').checked = producer.lj !== undefined ? !!producer.lj : true;
    item.querySelector('[data-field="producerDead"]').checked = !!producer.dead;
    const entryDifferentCheckbox = item.querySelector('[data-field="producerEntryNameDifferent"]');
    const entryDifferent = producer.entryNameDifferent !== undefined ? !!producer.entryNameDifferent : !!producer.entryName;
    entryDifferentCheckbox.checked = entryDifferent;
    entryDifferentCheckbox.addEventListener('change', function () {
        toggleProducerItemEntryField(item);
    });
    toggleProducerItemEntryField(item);
    item.addEventListener('dragstart', handleDragStart);
    item.addEventListener('dragend', handleDragEnd);
    item.addEventListener('dragover', handleProducerDragOver);
    item.addEventListener('drop', handleProducerDrop);
}

function handleProducerDragOver(e) {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
}

function handleProducerDrop(e) {
    e.preventDefault();
    const draggingItem = draggingElement;
    const list = document.getElementById('producerList');
    if (!list || !draggingItem || this === draggingItem || draggingItem.parentNode !== list) return;
    const items = [...list.querySelectorAll('.producer-item')];
    const draggingIndex = items.indexOf(draggingItem);
    const targetIndex = items.indexOf(this);
    if (draggingIndex < 0 || targetIndex < 0) return;
    if (draggingIndex < targetIndex) {
        list.insertBefore(draggingItem, this.nextSibling);
    } else {
        list.insertBefore(draggingItem, this);
    }
}

function removeProducerItem(itemId) {
    const item = document.querySelector(`#producerList .producer-item[data-item-id="${itemId}"]`);
    if (item) item.remove();
}

function getProducerData() {
    const items = document.querySelectorAll('#producerList .producer-item');
    const producers = [];
    items.forEach(item => {
        const name = item.querySelector('[data-field="producerName"]')?.value.trim() || '';
        const entryNameDifferent = item.querySelector('[data-field="producerEntryNameDifferent"]')?.checked || false;
        const entryName = entryNameDifferent ? (item.querySelector('[data-field="producerEntryName"]')?.value.trim() || '') : '';
        const lj = item.querySelector('[data-field="producerLj"]')?.checked || false;
        const dead = item.querySelector('[data-field="producerDead"]')?.checked || false;
        producers.push({ name, entryName, lj, dead, entryNameDifferent });
    });
    return producers;
}

const EXTRA_SECTION_TITLE_PRESETS = [
    { title: '背景', position: 'afterLead' },
    { title: '创作背景', position: 'afterLead' },
    { title: '歌曲背景', position: 'afterLead' },
    { title: '歌曲解说', position: 'afterSong' },
    { title: '相关成就', position: 'afterSong' },
    { title: '收录游戏', position: 'afterSong' },
    { title: '获奖记录', position: 'afterSong' },
    { title: '歌曲剧情', position: 'afterLyrics' },
    { title: '剧情简介', position: 'afterLyrics' },
    { title: '剧情解释', position: 'afterLyrics' },
    { title: '登场人物', position: 'afterLyrics' },
    { title: '二次创作', position: 'afterLyrics' },
    { title: '翻唱版本', position: 'afterLyrics' },
    { title: '衍生作品', position: 'afterLyrics' },
    { title: '小说', position: 'afterLyrics' },
    { title: '漫画', position: 'afterLyrics' },
    { title: '出版信息', position: 'afterLyrics' },
    { title: '评价', position: 'afterLyrics' },
    { title: '相关视频', position: 'afterLyrics' },
    { title: '相关条目', position: 'afterReferences' },
    { title: '外部链接', position: 'afterReferences' }
];

const EXTRA_SECTION_POSITION_OPTIONS = [
    { value: 'afterSong', label: '歌曲后、歌词前（默认）' },
    { value: 'afterLead', label: '导语后、歌曲前' },
    { value: 'beforeLead', label: 'Songbox 后、投稿文/简介前' },
    { value: 'afterLyrics', label: '歌词后、注释与外部链接前' },
    { value: 'afterReferences', label: '注释与外部链接后、模板前' },
    { value: 'afterTemplates', label: '页尾模板后、分类前' }
];

function handleExtraSectionTitlePresetChange(select) {
    const item = select.closest('.extra-section-item');
    if (!item) return;
    const titleInput = item.querySelector('[data-field="sectionTitle"]');
    const positionSelect = item.querySelector('[data-field="sectionPosition"]');
    const preset = EXTRA_SECTION_TITLE_PRESETS.find(entry => entry.title === select.value);
    if (preset) {
        if (titleInput) {
            titleInput.value = preset.title;
            titleInput.style.display = 'none';
        }
        if (positionSelect) positionSelect.value = preset.position;
    } else {
        if (titleInput) {
            const currentTitle = titleInput.value.trim();
            if (EXTRA_SECTION_TITLE_PRESETS.some(entry => entry.title === currentTitle)) {
                titleInput.value = '';
            }
            titleInput.style.display = '';
            titleInput.focus();
        }
    }
}

function initExtraSectionsList() {
    const list = document.getElementById('extraSectionsList');
    if (list) list.innerHTML = '';
}

function addExtraSectionItem(section = {}) {
    const list = document.getElementById('extraSectionsList');
    if (!list) return;
    const isNewItem = arguments.length === 0;
    const itemId = extraSectionItemId++;
    const item = document.createElement('div');
    item.className = 'extra-section-item';
    item.draggable = true;
    item.dataset.itemId = itemId;
    const presetOptions = [
        '<option value="__custom__">自定义标题</option>',
        ...EXTRA_SECTION_TITLE_PRESETS.map(entry => `<option value="${entry.title}">${entry.title}</option>`)
    ].join('');
    const positionOptions = EXTRA_SECTION_POSITION_OPTIONS
        .map(entry => `<option value="${entry.value}">${entry.label}</option>`)
        .join('');
    item.innerHTML = `
        <div class="extra-section-header">
            <span class="drag-handle">☰</span>
            <select class="extra-section-title-preset" data-field="sectionTitlePreset" onchange="handleExtraSectionTitlePresetChange(this)">
                ${presetOptions}
            </select>
            <select class="extra-section-position" data-field="sectionPosition">
                ${positionOptions}
            </select>
            <button type="button" class="btn-remove" onclick="removeExtraSectionItem(${itemId})">×</button>
        </div>
        <input type="text" class="extra-section-title" placeholder="自定义章节标题" data-field="sectionTitle">
        <textarea class="extra-section-content" rows="4" placeholder="章节内容（支持任意 wikitext）" data-field="sectionContent"></textarea>
    `;
    list.appendChild(item);
    const titleInput = item.querySelector('[data-field="sectionTitle"]');
    const presetSelect = item.querySelector('[data-field="sectionTitlePreset"]');
    const positionSelect = item.querySelector('[data-field="sectionPosition"]');
    const initialTitle = section.title || (isNewItem ? '创作背景' : '');
    const matchingPreset = EXTRA_SECTION_TITLE_PRESETS.find(entry => entry.title === initialTitle);
    titleInput.value = initialTitle;
    item.querySelector('[data-field="sectionContent"]').value = section.content || '';
    if (matchingPreset) {
        presetSelect.value = matchingPreset.title;
        titleInput.style.display = 'none';
        positionSelect.value = section.position || matchingPreset.position;
    } else {
        presetSelect.value = '__custom__';
        titleInput.style.display = '';
        positionSelect.value = section.position || 'afterSong';
    }
    item.addEventListener('dragstart', handleExtraSectionDragStart);
    item.addEventListener('dragend', handleExtraSectionDragEnd);
    item.addEventListener('dragover', handleExtraSectionDragOver);
    item.addEventListener('drop', handleExtraSectionDrop);
}

function removeExtraSectionItem(itemId) {
    const item = document.querySelector(`#extraSectionsList .extra-section-item[data-item-id="${itemId}"]`);
    if (item) item.remove();
}

function getExtraSectionsData() {
    const items = document.querySelectorAll('#extraSectionsList .extra-section-item');
    const sections = [];
    items.forEach(item => {
        const title = item.querySelector('[data-field="sectionTitle"]')?.value.trim() || '';
        const content = item.querySelector('[data-field="sectionContent"]')?.value || '';
        const position = item.querySelector('[data-field="sectionPosition"]')?.value || 'afterSong';
        sections.push({ title, content, position });
    });
    return sections;
}

function handleExtraSectionDragStart(e) {
    draggingElement = this;
    this.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', this.dataset.itemId);
}

function handleExtraSectionDragEnd(e) {
    draggingElement = null;
    this.classList.remove('dragging');
}

function handleExtraSectionDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
}

function handleExtraSectionDrop(e) {
    e.preventDefault();
    const draggingItem = draggingElement;
    const list = document.getElementById('extraSectionsList');
    if (draggingItem && this !== draggingItem && draggingItem.parentNode === list) {
        const items = [...list.querySelectorAll('.extra-section-item')];
        const draggingIndex = items.indexOf(draggingItem);
        const targetIndex = items.indexOf(this);
        if (draggingIndex < targetIndex) {
            this.parentNode.insertBefore(draggingItem, this.nextSibling);
        } else {
            this.parentNode.insertBefore(draggingItem, this);
        }
    }
}

let tabsVersionItemId = 0;
const tabsVersionState = [];
let tabsVersionEditingId = null;

function initTabsVersionList() {
    tabsVersionState.length = 0;
    renderTabsVersionList();
}

function getTabsVersionsData() {
    return tabsVersionState.map(item => ({
        label: item.label,
        vocalist: item.vocalist,
        songName: item.songName,
        producer: item.producer,
        image: item.image,
        imageInfo: item.imageInfo,
        color: item.color,
        honor: item.honor,
        extraParams: item.extraParams,
        submissionCards: item.submissionCards,
        postText: item.postText,
        intro: item.intro
    }));
}

function loadTabsVersionList(items) {
    tabsVersionState.length = 0;
    (items || []).forEach(item => {
        if (!item || !String(item.label || '').trim()) return;
        tabsVersionState.push({
            id: tabsVersionItemId++,
            label: String(item.label || '').trim(),
            vocalist: String(item.vocalist || ''),
            songName: String(item.songName || ''),
            producer: String(item.producer || ''),
            image: String(item.image || ''),
            imageInfo: String(item.imageInfo || ''),
            color: String(item.color || ''),
            honor: String(item.honor || ''),
            extraParams: String(item.extraParams || ''),
            submissionCards: String(item.submissionCards || ''),
            postText: String(item.postText || ''),
            intro: String(item.intro || '')
        });
    });
    renderTabsVersionList();
}

function renderTabsVersionList() {
    const list = document.getElementById('tabsVersionList');
    if (!list) return;
    list.innerHTML = '';
    tabsVersionState.forEach(item => {
        const card = document.createElement('div');
        card.className = 'tabs-version-item';
        card.dataset.itemId = item.id;
        const info = document.createElement('div');
        info.className = 'tabs-version-info';
        const title = document.createElement('strong');
        title.textContent = item.label;
        const summary = document.createElement('div');
        summary.className = 'tabs-version-summary';
        const overrides = [];
        if (item.vocalist) overrides.push('演唱');
        if (item.songName) overrides.push('歌曲名称');
        if (item.producer) overrides.push('P主');
        if (item.image) overrides.push('图片');
        if (item.imageInfo) overrides.push('图片信息');
        if (item.color) overrides.push('颜色');
        if (item.honor) overrides.push('荣誉题头');
        if (item.extraParams) overrides.push('额外参数');
        if (item.submissionCards) overrides.push('投稿卡片');
        if (item.postText) overrides.push('版本投稿文');
        if (item.intro) overrides.push('版本简介');
        summary.textContent = overrides.length ? '覆盖：' + overrides.join('、') : '沿用主版本字段';
        info.appendChild(title);
        info.appendChild(summary);
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'btn-advanced-edit';
        editBtn.textContent = '编辑';
        editBtn.addEventListener('click', function () { openTabsVersionModal(item.id); });
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'btn-remove';
        removeBtn.textContent = '×';
        removeBtn.addEventListener('click', function () { removeTabsVersionItem(item.id); });
        card.appendChild(info);
        card.appendChild(editBtn);
        card.appendChild(removeBtn);
        list.appendChild(card);
    });
}

function openTabsVersionModal(itemId) {
    const modal = document.getElementById('tabsVersionModal');
    if (!modal) return;
    tabsVersionEditingId = itemId !== undefined ? itemId : null;
    const item = tabsVersionEditingId !== null
        ? tabsVersionState.find(entry => String(entry.id) === String(tabsVersionEditingId))
        : null;
    document.getElementById('tabsVersionModalTitle').textContent = item ? '编辑版本' : '添加版本';
    const values = item || { label: '', vocalist: '', songName: '', producer: '', image: '', imageInfo: '', color: '', honor: '', extraParams: '', submissionCards: '', postText: '', intro: '' };
    document.getElementById('tabsVersionLabel').value = values.label || '';
    document.getElementById('tabsVersionVocalist').value = values.vocalist || '';
    document.getElementById('tabsVersionSongName').value = values.songName || '';
    document.getElementById('tabsVersionProducer').value = values.producer || '';
    document.getElementById('tabsVersionImage').value = values.image || '';
    document.getElementById('tabsVersionImageInfo').value = values.imageInfo || '';
    document.getElementById('tabsVersionColor').value = values.color || '';
    document.getElementById('tabsVersionHonor').value = values.honor || '';
    document.getElementById('tabsVersionExtraParams').value = values.extraParams || '';
    document.getElementById('tabsVersionSubmissionCards').value = values.submissionCards || '';
    document.getElementById('tabsVersionPostText').value = values.postText || '';
    document.getElementById('tabsVersionIntro').value = values.intro || '';
    modal.style.display = 'flex';
}

function closeTabsVersionModal() {
    const modal = document.getElementById('tabsVersionModal');
    if (modal) modal.style.display = 'none';
    tabsVersionEditingId = null;
}

function saveTabsVersionModal() {
    const label = document.getElementById('tabsVersionLabel').value.trim();
    if (!label) {
        showToast('请填写版本标签名！', 'error');
        return;
    }
    const data = {
        label,
        vocalist: document.getElementById('tabsVersionVocalist').value.trim(),
        songName: document.getElementById('tabsVersionSongName').value.trim(),
        producer: document.getElementById('tabsVersionProducer').value.trim(),
        image: document.getElementById('tabsVersionImage').value.trim(),
        imageInfo: document.getElementById('tabsVersionImageInfo').value.trim(),
        color: document.getElementById('tabsVersionColor').value.trim(),
        honor: document.getElementById('tabsVersionHonor').value.trim(),
        extraParams: document.getElementById('tabsVersionExtraParams').value,
        submissionCards: document.getElementById('tabsVersionSubmissionCards').value.trim(),
        postText: document.getElementById('tabsVersionPostText').value.trim(),
        intro: document.getElementById('tabsVersionIntro').value.trim()
    };
    if (tabsVersionEditingId !== null) {
        const item = tabsVersionState.find(entry => String(entry.id) === String(tabsVersionEditingId));
        if (item) Object.assign(item, data);
    } else {
        tabsVersionState.push({ id: tabsVersionItemId++, ...data });
    }
    renderTabsVersionList();
    closeTabsVersionModal();
}

function removeTabsVersionItem(itemId) {
    const index = tabsVersionState.findIndex(entry => String(entry.id) === String(itemId));
    if (index >= 0) {
        tabsVersionState.splice(index, 1);
        renderTabsVersionList();
    }
}

function toggleTabsMode() {
    const enabled = document.getElementById('useTabsMode')?.checked || false;
    const options = document.getElementById('tabsModeOptions');
    if (options) options.style.display = enabled ? 'block' : 'none';
}

function hasRawReferenceMarkup() {
    const values = [];
    const pushFormValue = id => {
        const el = document.getElementById(id);
        if (el && el.value) values.push(el.value);
    };
    ['extraIntro', 'customIntroText', 'lyricsOriginal', 'lyricsTranslated', 'lyricsPhotrans', 'postTextOriginal', 'postTextTranslated', 'postTextCreditCustom', 'producerName', 'customImageInfo', 'customSongNameMarkup', 'tabsExtraParams'].forEach(pushFormValue);
    getProducerData().forEach(producer => values.push(producer.name || ''));
    getExtraSectionsData().forEach(section => values.push(section.content || ''));
    getTopTemplatesData().forEach(template => values.push(template.params || ''));
    ['intro', 'lyrics', 'songbox'].forEach(type => {
        getAdvancedParamsData(type).forEach(param => values.push(param.value || ''));
    });
    getTabsVersionsData().forEach(version => {
        values.push(version.intro || '', version.extraParams || '', version.honor || '', version.postText || '', version.submissionCards || '');
    });
    getAdditionalTemplatesData().forEach(template => values.push(template.params || ''));
    return values.some(value => /<ref\b/i.test(value || ''));
}

function hasGeneratedReferences() {
    const translatorName = getFormValue('translatorName');
    const translatorIsUser = getCheckboxValue('translatorIsUser');
    const translationSource = getFormValue('translationSource');
    if (translatorName && !translatorIsUser && translationSource) return true;
    return hasRawReferenceMarkup();
}

function toggleRemoveReferencesOption() {
    const group = document.getElementById('removeReferencesSectionGroup');
    if (!group) return;
    group.style.display = hasGeneratedReferences() ? 'none' : 'block';
}

let topTemplateItemId = 0;

function initTopTemplatesList() {
    const list = document.getElementById('topTemplatesList');
    if (list) list.innerHTML = '';
}

function addTopTemplateItem(template = {}) {
    const list = document.getElementById('topTemplatesList');
    if (!list) return;
    const itemId = topTemplateItemId++;
    const item = document.createElement('div');
    item.className = 'additional-template-item';
    item.dataset.itemId = itemId;
    item.innerHTML = `
        <div class="additional-template-row">
            <input type="text" class="additional-template-name" placeholder="顶部模板名（如：R-15）" data-field="templateName">
            <input type="text" class="additional-template-params" placeholder="额外参数（可选，如：1=...）" data-field="templateParams">
            <button type="button" class="btn-remove" onclick="removeTopTemplateItem(${itemId})">×</button>
        </div>
    `;
    list.appendChild(item);
    item.querySelector('[data-field="templateName"]').value = template.name || '';
    item.querySelector('[data-field="templateParams"]').value = template.params || '';
}

function removeTopTemplateItem(itemId) {
    const item = document.querySelector(`#topTemplatesList .additional-template-item[data-item-id="${itemId}"]`);
    if (item) item.remove();
}

function getTopTemplatesData() {
    const items = document.querySelectorAll('#topTemplatesList .additional-template-item');
    const templates = [];
    items.forEach(item => {
        const name = item.querySelector('[data-field="templateName"]')?.value.trim() || '';
        const params = item.querySelector('[data-field="templateParams"]')?.value.trim() || '';
        if (name) templates.push({ name, params });
    });
    return templates;
}

let additionalTemplateItemId = 0;
let additionalCategoryItemId = 0;
let draggingCategoryItem = null;

function initAdditionalTemplatesList() {
    const list = document.getElementById('additionalTemplatesList');
    if (list) list.innerHTML = '';
}

function addAdditionalTemplateItem(template = {}) {
    const list = document.getElementById('additionalTemplatesList');
    if (!list) return;
    const itemId = additionalTemplateItemId++;
    const item = document.createElement('div');
    item.className = 'additional-template-item';
    item.dataset.itemId = itemId;
    item.innerHTML = `
        <div class="additional-template-row">
            <input type="text" class="additional-template-name" placeholder="模板名（如：The VOCALOID Collection2024春）" data-field="templateName">
            <input type="text" class="additional-template-params" placeholder="额外参数（可选，如：state=collapsed）" data-field="templateParams">
            <button type="button" class="btn-remove" onclick="removeAdditionalTemplateItem(${itemId})">×</button>
        </div>
    `;
    list.appendChild(item);
    item.querySelector('[data-field="templateName"]').value = template.name || '';
    item.querySelector('[data-field="templateParams"]').value = template.params || '';
}

function removeAdditionalTemplateItem(itemId) {
    const item = document.querySelector(`#additionalTemplatesList .additional-template-item[data-item-id="${itemId}"]`);
    if (item) item.remove();
}

function getAdditionalTemplatesData() {
    const items = document.querySelectorAll('#additionalTemplatesList .additional-template-item');
    const templates = [];
    items.forEach(item => {
        const name = item.querySelector('[data-field="templateName"]')?.value.trim() || '';
        const params = item.querySelector('[data-field="templateParams"]')?.value.trim() || '';
        templates.push({ name, params });
    });
    return templates;
}

function initAdditionalCategoriesList() {
    const list = document.getElementById('additionalCategoriesList');
    if (!list) return;
    list.querySelectorAll('.additional-category-item').forEach(item => item.remove());
    if (!list.dataset.dragBound) {
        list.addEventListener('dragover', function (e) {
            e.preventDefault();
            if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
        });
        list.addEventListener('drop', function (e) {
            if (e.target && e.target.closest && e.target.closest('.additional-category-item')) return;
            e.preventDefault();
            if (draggingCategoryItem) {
                const addBtn = list.querySelector('.category-add-btn');
                list.insertBefore(draggingCategoryItem, addBtn || null);
            }
        });
        list.dataset.dragBound = '1';
    }
}

function createAdditionalCategoryItemElement() {
    const item = document.createElement('div');
    item.className = 'additional-category-item';
    item.dataset.itemId = String(additionalCategoryItemId++);
    item.addEventListener('dragstart', handleCategoryDragStart);
    item.addEventListener('dragend', handleCategoryDragEnd);
    item.addEventListener('dragover', handleCategoryDragOver);
    item.addEventListener('drop', handleCategoryDrop);
    return item;
}

function renderAdditionalCategoryBubble(item, value) {
    item.innerHTML = '';
    item.draggable = true;
    item.classList.remove('editing');
    const bubble = document.createElement('span');
    bubble.className = 'category-bubble';
    bubble.textContent = value;
    bubble.title = '点击编辑，拖动调整顺序';
    bubble.addEventListener('click', function () {
        editAdditionalCategoryItem(item);
    });
    item.appendChild(bubble);
}

function renderAdditionalCategoryInput(item, value, shouldFocus) {
    item.innerHTML = '';
    item.draggable = false;
    item.classList.add('editing');
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'category-bubble-input';
    input.placeholder = '分类名称';
    input.value = value || '';
    input.addEventListener('blur', function () {
        const trimmed = input.value.trim();
        if (trimmed) {
            renderAdditionalCategoryBubble(item, trimmed);
        } else {
            item.remove();
        }
    });
    input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            input.blur();
        }
    });
    item.appendChild(input);
    if (shouldFocus) input.focus();
}

function editAdditionalCategoryItem(item) {
    const bubble = item.querySelector('.category-bubble');
    if (!bubble) return;
    renderAdditionalCategoryInput(item, bubble.textContent || '', true);
}

function addAdditionalCategoryItem(initialValue = '', asBubble = false) {
    const list = document.getElementById('additionalCategoriesList');
    if (!list) return null;
    const value = typeof initialValue === 'string' ? initialValue.trim() : '';
    if (asBubble && !value) return null;
    const item = createAdditionalCategoryItemElement();
    const addBtn = list.querySelector('.category-add-btn');
    list.insertBefore(item, addBtn || null);
    if (asBubble) {
        renderAdditionalCategoryBubble(item, value);
    } else {
        renderAdditionalCategoryInput(item, value, true);
    }
    return item;
}

function getAdditionalCategoriesData() {
    const items = document.querySelectorAll('#additionalCategoriesList .additional-category-item');
    const categories = [];
    items.forEach(item => {
        const bubble = item.querySelector('.category-bubble');
        const input = item.querySelector('.category-bubble-input');
        const value = (bubble ? bubble.textContent : input ? input.value : '').trim();
        if (value) categories.push(value);
    });
    return categories;
}

function handleCategoryDragStart(e) {
    if (this.classList.contains('editing')) {
        e.preventDefault();
        return;
    }
    draggingCategoryItem = this;
    this.classList.add('dragging');
    if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        try {
            e.dataTransfer.setData('text/plain', this.dataset.itemId || '');
        } catch (_) {}
    }
}

function handleCategoryDragEnd() {
    this.classList.remove('dragging');
    draggingCategoryItem = null;
}

function handleCategoryDragOver(e) {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
}

function handleCategoryDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    const list = document.getElementById('additionalCategoriesList');
    if (!list || !draggingCategoryItem || this === draggingCategoryItem) return;
    const items = [...list.querySelectorAll('.additional-category-item')];
    const dragIndex = items.indexOf(draggingCategoryItem);
    const targetIndex = items.indexOf(this);
    if (dragIndex < 0 || targetIndex < 0) return;
    if (dragIndex < targetIndex) {
        list.insertBefore(draggingCategoryItem, this.nextSibling);
    } else {
        list.insertBefore(draggingCategoryItem, this);
    }
}

const ADVANCED_PARAM_CATALOG = {
    intro: [
        {
            key: 'lbgcolor',
            label: 'lbgcolor（左侧标签背景色）',
            type: 'text',
            placeholder: '#66cdaa',
            description: '左侧标签背景色（CSS 颜色值，默认 #66cdaa）；未设置 ltcolor 时会自动计算合适的文字颜色。'
        },
        {
            key: 'ltcolor',
            label: 'ltcolor（左侧标签文字颜色）',
            type: 'text',
            placeholder: '如：#052439',
            description: '左侧标签文字颜色；未设置时根据 lbgcolor 自动取色，默认白色。'
        },
        {
            key: 'rbdcolor',
            label: 'rbdcolor（右侧单元格边框颜色）',
            type: 'text',
            placeholder: '如：#717171',
            description: '右侧内容单元格边框颜色；默认与 lbgcolor 相同。'
        },
        {
            key: 'LDC',
            label: 'LDC（版权/授权声明）',
            type: 'select',
            defaultValue: 'yes',
            options: [
                { value: 'yes', label: 'yes（默认版权声明）' },
                { value: 'PD', label: 'PD（公有领域）' },
                { value: 'CC0', label: 'CC0' },
                { value: 'Authorized', label: 'Authorized（作者授权）' },
                { value: '授权', label: '授权（同 Authorized）' }
            ],
            description: '版权/授权声明：yes 为默认版权声明，PD/CC0 为公有领域，Authorized/授权 为作者授权（需配合 author、授权信息、anchor）。'
        },
        {
            key: 'author',
            label: 'author（作者名）',
            type: 'text',
            placeholder: '作者名',
            description: '作者名，仅在 LDC 为 Authorized/授权 时使用。'
        },
        {
            key: 'anchor',
            label: 'anchor（授权信息章节锚点）',
            type: 'text',
            placeholder: '授权信息章节锚点',
            description: '授权信息章节锚点；未填写“授权信息”时默认链接到讨论页的该锚点。'
        },
        {
            key: '授权信息',
            label: '授权信息（授权说明或链接）',
            type: 'text',
            placeholder: '授权信息链接或说明',
            description: '授权说明或链接，仅在 LDC 为 Authorized/授权 时使用；留空时链接到讨论页对应锚点。'
        },
        {
            key: '__introVocalistMode',
            label: '歌姬行写法（输出选项）',
            type: 'select',
            defaultValue: 'group',
            options: [
                { value: 'group', label: 'group/list（|groupN = 演唱 / |listN = 歌姬）' },
                { value: 'param', label: '单独参数（|演唱 = 歌姬）' }
            ],
            description: '控制歌姬在制作人员一览中的写法：分组列表（默认）或单独一行“演唱 = 歌姬”。'
        },
        {
            key: '__introHideMode',
            label: '制作人一览折叠方式（输出选项）',
            type: 'select',
            defaultValue: 'auto',
            options: [
                { value: 'auto', label: '自动（超过5人使用Hide折叠）' },
                { value: 'never', label: '不折叠' },
                { value: 'always', label: '始终折叠' }
            ],
            description: '制作人员一览的折叠方式：超过 5 人时折叠（默认）、不折叠或始终折叠。'
        },
        {
            key: '__custom__',
            label: '自定义参数（自行填写参数名）',
            type: 'text',
            placeholder: '请输入参数值',
            description: '按“参数名 = 参数值”追加为一行（如 演唱 = [[v flower]]）；参数名不能以 __ 开头。'
        }
    ],
    lyrics: [
        {
            key: 'width',
            label: 'width（容器宽度）',
            type: 'text',
            placeholder: '如：100% 或 800px',
            description: '歌词框宽度，如 100% 或 800px。'
        },
        {
            key: 'llang',
            label: 'llang（原文语言标签）',
            type: 'text',
            placeholder: 'ja（默认 ja）',
            description: '原文语言标签，默认 ja。'
        },
        {
            key: 'rlang',
            label: 'rlang（译文语言标签）',
            type: 'text',
            placeholder: 'zh（默认 zh）',
            description: '译文语言标签，默认 zh。Multi 模板中仅作用于带 [r,tra] 别名的首张译文卡片；其余译文请使用卡片“语言”字段。'
        },
        {
            key: 'lstyle',
            label: 'lstyle（原文样式）',
            type: 'text',
            placeholder: '如：color:#A8C180',
            description: '原文歌词区域样式（如 color:#A8C180）；在 colors 模板中也用作合唱色块的颜色。'
        },
        {
            key: 'rstyle',
            label: 'rstyle（译文样式）',
            type: 'text',
            placeholder: '如：color:#A8C180',
            description: '译文歌词区域样式。Multi 模板中仅作用于首张译文卡片；其余译文请使用卡片“样式”字段。'
        },
        {
            key: 'containerstyle',
            label: 'containerstyle（容器样式）',
            type: 'text',
            placeholder: '如：background:#e4f2e6;color:#a1bd8c',
            description: '整个歌词框的附加样式，如背景色。'
        },
        {
            key: 'hasRuby',
            label: 'hasRuby（声明含 ruby 注音）',
            type: 'select',
            defaultValue: '1',
            options: [
                { value: '1', label: '1（启用）' }
            ],
            description: '声明歌词含 ruby 注音（值为 1）。勾选“振假名”时会自动输出，无需重复添加；不填写时模板会尝试自动检测。'
        },
        {
            key: 'override',
            label: 'override（抑制默认版权提示）',
            type: 'select',
            defaultValue: '1',
            options: [
                { value: '1', label: '1（抑制默认版权提示）' }
            ],
            description: '设为 1 时跳过默认版权提示；Multi 中仅隐藏模板外壳的版权小字，不参与其他模板的 LDC/ac 提示逻辑。'
        },
        {
            key: 'templatestyles',
            label: 'templatestyles（自定义模板样式）',
            type: 'text',
            placeholder: '<templatestyles src="path/to/styles.css" />',
            description: '自定义 TemplateStyles，格式如 <templatestyles src="path/to/styles.css" />。仅 LyricsKai/hover 与 LyricsKai/colors/hover 生效；其他模板（含 Roma/hover）不读取该参数。'
        },
        {
            key: 'colors',
            label: 'colors（角色颜色）',
            type: 'text',
            placeholder: '如：red; blue; #666 或 lg(left, red, blue)',
            description: '各角色颜色，用半角分号 ; 分隔（最多 99 个）；支持 lg()、rg()、co()、rb() 等渐变/组合写法及“颜色=别名”。'
        },
        {
            key: 'charas',
            label: 'charas（角色名）',
            type: 'text',
            placeholder: '如：初音未来；镜音铃',
            description: '各角色名，用全角分号 ； 分隔并与 colors 一一对应；支持括号消歧义、(@nolink)、(@link:链接)，可多写一个全局提示文字。'
        },
        {
            key: 'traColors',
            label: 'traColors（译文颜色解析）',
            type: 'select',
            defaultValue: 'on',
            options: [
                { value: 'on', label: 'on（启用）' }
            ],
            description: '启用译文中的颜色标记解析。仅 Colors 系有效；Multi 中仅作用于带 tra 别名的首译文，其他译文请使用卡片“解析颜色标记”复选框。'
        },
        {
            key: 'charaBlock',
            label: 'charaBlock（角色颜色提示块）',
            type: 'select',
            defaultValue: 'on',
            options: [
                { value: 'on', label: 'on（启用）' }
            ],
            description: '在歌词上方显示角色颜色提示块。'
        },
        {
            key: 'chorusName',
            label: 'chorusName（合唱提示框文字）',
            type: 'text',
            placeholder: '如：全员合唱',
            description: '合唱提示框的文字，默认“合唱”。'
        },
        {
            key: 'groupName',
            label: 'groupName（合唱色块文字）',
            type: 'text',
            placeholder: '如：合唱',
            description: '合唱色块的文字，默认“合唱”；不能使用链接。'
        },
        {
            key: '__photransButton',
            label: '输出选项：歌词前输出 {{Photrans/button}}（可填参数）',
            type: 'text',
            defaultValue: '1',
            placeholder: '如：1（无参数）、hidden、align=left、float=1、hidden|float=1|align=left',
            description: '在歌词前添加 Photrans 注音按钮。填 1 输出无参数模板；可填参数：hidden（初始关闭注音）、align=left/center/right（对齐，默认 right）、float=1（使用 float 布局避免空行），多个参数用 | 分隔。'
        },
        {
            key: '__custom__',
            label: '自定义参数（自行填写参数名）',
            type: 'text',
            placeholder: '请输入参数值',
            description: '追加未列出的参数，每项输出一行“|参数名=参数值”；参数名不能以 __ 开头。请勿填写页面已自动生成的参数（如 original、translated、photrans、fold、name、Multi 版本名/后缀、colorsMode、errMsg 等），冲突时将在校验栏报错并阻止生成。'
        }
    ],
    songbox: [
        {
            key: 'UP主',
            label: 'UP主（bilibili 投稿 UP主名）',
            type: 'text',
            placeholder: '如：夜溶茶',
            description: 'bilibili 投稿的 UP 主名称；不会自动添加链接。'
        },
        {
            key: '颜色1',
            label: '颜色1（多段颜色 1）',
            type: 'text',
            placeholder: '如：#0043EE;color:#FFFBF7;',
            description: '多段/渐变配色参数，可填写 CSS 颜色或模板字符串。'
        },
        {
            key: '颜色2',
            label: '颜色2（多段颜色 2）',
            type: 'text',
            placeholder: '如：#4278F4;color:#FFFBF7;',
            description: '多段配色参数之二。'
        },
        {
            key: '颜色3',
            label: '颜色3（多段颜色 3）',
            type: 'text',
            placeholder: '如：#85A6FA;color:#FFFBF7;',
            description: '多段配色参数之三。'
        },
        {
            key: '__custom__',
            label: '自定义参数（自行填写参数名）',
            type: 'text',
            placeholder: '请输入参数值',
            description: '追加未列出的 Songbox 参数（如 音乐平台、投稿），每项输出一行“|参数名 = 参数值”。'
        }
    ]
};

const LYRICS_ADVANCED_PARAM_SCOPE = {
    width: 'all',
    llang: 'all',
    rlang: 'all',
    lstyle: 'all',
    rstyle: 'all',
    containerstyle: 'all',
    hasRuby: 'all',
    override: 'all',
    templatestyles: 'hover',
    colors: 'colors',
    charas: 'colors',
    traColors: 'colors',
    charaBlock: 'colors',
    chorusName: 'colors',
    groupName: 'colors',
    __photransButton: 'all',
    __custom__: 'all'
};

let advancedParamItemId = 0;
const advancedParamState = { intro: [], lyrics: [], songbox: [] };
const advancedParamModalState = { cardType: null, editingId: null };

function getAdvancedParamCatalog(cardType) {
    return ADVANCED_PARAM_CATALOG[cardType] || [];
}

function getAdvancedParamEntry(cardType, key) {
    return getAdvancedParamCatalog(cardType).find(entry => entry.key === key) || null;
}

function normalizeAdvancedParamKey(cardType, key) {
    if (cardType === 'intro' && key === 'ldc') return 'LDC';
    return key;
}

function getAdvancedParamsData(cardType) {
    return (advancedParamState[cardType] || []).map(item => ({ key: item.key, value: item.value }));
}

function getAdvancedParamValue(cardType, key, fallback) {
    const item = (advancedParamState[cardType] || []).find(i => i.key === key);
    return item ? item.value : fallback;
}

function getCurrentLyricsTemplateValue() {
    const select = document.getElementById('lyricsTemplate');
    return select && select.value ? select.value : 'LyricsKai';
}

function isAdvancedParamAvailableForBranch(paramKey, templateValue) {
    const scope = LYRICS_ADVANCED_PARAM_SCOPE[paramKey];
    if (!scope || scope === 'all') return true;
    const value = templateValue || getCurrentLyricsTemplateValue();
    if (scope === 'hover') {
        return value === 'LyricsKai/hover' || value === 'LyricsKai/colors/hover';
    }
    if (scope === 'colors') {
        return value === 'LyricsKai/colors'
            || value === 'LyricsKai/colors/hover'
            || value === 'LyricsKai/multi'
            || value === 'LyricsKai/colors/multi';
    }
    return true;
}

function renderAdvancedParamsList(cardType) {
    const listIdMap = {
        intro: 'introAdvancedParamsList',
        lyrics: 'lyricsAdvancedParamsList',
        songbox: 'songboxAdvancedParamsList'
    };
    const list = document.getElementById(listIdMap[cardType]);
    if (!list) return;
    list.innerHTML = '';
    const allItems = advancedParamState[cardType] || [];
    const currentTemplate = cardType === 'lyrics' ? getCurrentLyricsTemplateValue() : '';
    const isInactiveForBranch = function (item) {
        if (cardType !== 'lyrics') return false;
        const entry = getAdvancedParamEntry(cardType, item.key);
        return !!(entry && entry.key !== '__custom__' && !isAdvancedParamAvailableForBranch(item.key, currentTemplate));
    };
    const activeItems = allItems.filter(item => !isInactiveForBranch(item));
    const inactiveItems = allItems.filter(item => isInactiveForBranch(item));

    activeItems.forEach(item => {
        const entry = getAdvancedParamEntry(cardType, item.key);
        const isCatalogEntry = entry && entry.key !== '__custom__';
        const label = isCatalogEntry ? entry.label : item.key;
        let valueLabel = item.value;
        if (isCatalogEntry && entry.type === 'select' && entry.options) {
            const opt = entry.options.find(o => o.value === item.value);
            if (opt) valueLabel = opt.label;
        }
        const row = document.createElement('div');
        row.className = 'advanced-param-item';
        row.dataset.itemId = item.id;
        const keySpan = document.createElement('span');
        keySpan.className = 'advanced-param-key';
        keySpan.textContent = label;
        const valueSpan = document.createElement('span');
        valueSpan.className = 'advanced-param-value';
        valueSpan.textContent = valueLabel;
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'btn-advanced-edit';
        editBtn.textContent = '编辑';
        editBtn.addEventListener('click', function () { openAdvancedParamModal(cardType, item.id); });
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'btn-remove';
        removeBtn.textContent = '×';
        removeBtn.addEventListener('click', function () { removeAdvancedParamItem(cardType, item.id); });
        row.appendChild(keySpan);
        row.appendChild(valueSpan);
        row.appendChild(editBtn);
        row.appendChild(removeBtn);
        list.appendChild(row);
    });

    if (cardType === 'lyrics') {
        const hint = document.getElementById('lyricsAdvancedParamsScopeHint');
        if (hint) {
            const catalogEntries = getAdvancedParamCatalog('lyrics').filter(entry => entry.key !== '__custom__');
            const availableEntries = catalogEntries.filter(entry => isAdvancedParamAvailableForBranch(entry.key, currentTemplate));
            hint.innerHTML = '';
            const summary = document.createElement('span');
            summary.textContent = `当前分支可选高级参数 ${availableEntries.length} 项（目录共 ${catalogEntries.length} 项，另有自定义参数入口）；已选 ${allItems.length} 项，其中当前分支生效 ${activeItems.length} 项。`;
            hint.appendChild(summary);
            if (inactiveItems.length > 0) {
                const hiddenInfo = document.createElement('span');
                hiddenInfo.textContent = ` 另有 ${inactiveItems.length} 项不适用于当前分支，已暂存隐藏（${inactiveItems.map(item => item.key).join('、')}）；切回对应分支后自动恢复。`;
                hint.appendChild(hiddenInfo);
                const clearBtn = document.createElement('button');
                clearBtn.type = 'button';
                clearBtn.className = 'btn btn-small btn-outline advanced-param-clear-inactive';
                clearBtn.textContent = '移除不适用参数';
                clearBtn.addEventListener('click', removeInactiveLyricsAdvancedParams);
                hint.appendChild(clearBtn);
            }
            hint.style.display = 'block';
        }
        updateLyricsValidation();
    }
}

function removeInactiveLyricsAdvancedParams() {
    const currentTemplate = getCurrentLyricsTemplateValue();
    advancedParamState.lyrics = (advancedParamState.lyrics || []).filter(item => {
        const entry = getAdvancedParamEntry('lyrics', item.key);
        const isCatalogEntry = entry && entry.key !== '__custom__';
        return !isCatalogEntry || isAdvancedParamAvailableForBranch(item.key, currentTemplate);
    });
    renderAdvancedParamsList('lyrics');
}

function loadAdvancedParams(cardType, items) {
    advancedParamState[cardType] = [];
    (items || []).forEach(item => {
        if (!item || !item.key) return;
        const key = normalizeAdvancedParamKey(cardType, String(item.key));
        if (advancedParamState[cardType].some(existing => existing.key === key)) return;
        const value = item.value === undefined || item.value === null ? '' : String(item.value);
        advancedParamState[cardType].push({ id: advancedParamItemId++, key, value });
    });
    renderAdvancedParamsList(cardType);
}

function removeAdvancedParamItem(cardType, itemId) {
    advancedParamState[cardType] = (advancedParamState[cardType] || []).filter(i => String(i.id) !== String(itemId));
    renderAdvancedParamsList(cardType);
}

function handleAdvancedParamSelectChange(prefillValue) {
    const cardType = advancedParamModalState.cardType;
    const select = document.getElementById('advancedParamSelect');
    if (!select) return;
    const selectedKey = select.value;
    const isCustom = selectedKey === '__custom__';
    const customGroup = document.getElementById('advancedParamCustomKeyGroup');
    if (customGroup) customGroup.style.display = isCustom ? 'block' : 'none';
    const entry = getAdvancedParamEntry(cardType, selectedKey) || getAdvancedParamEntry(cardType, '__custom__');
    const descEl = document.getElementById('advancedParamDescription');
    if (descEl) descEl.textContent = entry ? entry.description : '';
    const input = document.getElementById('advancedParamValueInput');
    const textarea = document.getElementById('advancedParamValueTextarea');
    const valueSelect = document.getElementById('advancedParamValueSelect');
    input.style.display = 'none';
    textarea.style.display = 'none';
    valueSelect.style.display = 'none';
    const value = prefillValue !== undefined ? prefillValue : (entry && entry.defaultValue !== undefined ? entry.defaultValue : '');
    if (entry && entry.type === 'select' && entry.options) {
        valueSelect.innerHTML = '';
        entry.options.forEach(opt => {
            const option = document.createElement('option');
            option.value = opt.value;
            option.textContent = opt.label;
            valueSelect.appendChild(option);
        });
        const selected = value || (entry.defaultValue || entry.options[0].value);
        valueSelect.value = selected;
        valueSelect.style.display = 'block';
    } else if (entry && entry.type === 'textarea') {
        textarea.value = value || '';
        textarea.placeholder = (entry && entry.placeholder) || '';
        textarea.style.display = 'block';
    } else {
        input.value = value || '';
        input.placeholder = (entry && entry.placeholder) || '';
        input.style.display = 'block';
    }
}

function openAdvancedParamModal(cardType, itemId) {
    const modal = document.getElementById('advancedParamModal');
    if (!modal) return;
    advancedParamModalState.cardType = cardType;
    advancedParamModalState.editingId = itemId !== undefined ? itemId : null;
    const title = document.getElementById('advancedParamModalTitle');
    title.textContent = itemId !== undefined ? '编辑高级参数' : '添加高级参数';
    const select = document.getElementById('advancedParamSelect');
    select.innerHTML = '';
    const editingItem = itemId !== undefined
        ? (advancedParamState[cardType] || []).find(i => String(i.id) === String(itemId))
        : null;
    const currentTemplateValue = getCurrentLyricsTemplateValue();
    getAdvancedParamCatalog(cardType).forEach(entry => {
        const isCustomEntry = entry.key === '__custom__';
        const editingThisEntry = editingItem && entry.key !== '__custom__' && editingItem.key === entry.key;
        if (cardType === 'lyrics' && !isCustomEntry && !editingThisEntry
            && !isAdvancedParamAvailableForBranch(entry.key, currentTemplateValue)) {
            return;
        }
        const opt = document.createElement('option');
        opt.value = entry.key;
        opt.textContent = entry.label + (editingThisEntry && !isAdvancedParamAvailableForBranch(entry.key, currentTemplateValue)
            ? '（当前分支不生效）'
            : '');
        select.appendChild(opt);
    });
    const customKeyInput = document.getElementById('advancedParamCustomKey');
    customKeyInput.value = '';
    if (itemId !== undefined) {
        if (editingItem) {
            const entry = getAdvancedParamEntry(cardType, editingItem.key);
            if (entry && entry.key !== '__custom__') {
                select.value = entry.key;
                handleAdvancedParamSelectChange(editingItem.value);
            } else {
                select.value = '__custom__';
                customKeyInput.value = editingItem.key;
                handleAdvancedParamSelectChange(editingItem.value);
            }
        } else {
            select.selectedIndex = 0;
            handleAdvancedParamSelectChange();
        }
    } else {
        select.selectedIndex = 0;
        handleAdvancedParamSelectChange();
    }
    modal.style.display = 'flex';
}

function closeAdvancedParamModal() {
    const modal = document.getElementById('advancedParamModal');
    if (modal) modal.style.display = 'none';
    advancedParamModalState.cardType = null;
    advancedParamModalState.editingId = null;
}

function saveAdvancedParam() {
    const cardType = advancedParamModalState.cardType;
    if (!cardType) return;
    const select = document.getElementById('advancedParamSelect');
    const rawKey = select.value;
    let key = rawKey;
    if (rawKey === '__custom__') {
        key = document.getElementById('advancedParamCustomKey').value.trim();
        if (!key) {
            showToast('请输入自定义参数名！', 'error');
            return;
        }
        if (key.startsWith('__')) {
            showToast('自定义参数名不能以 __ 开头！', 'error');
            return;
        }
    }
    if (cardType === 'lyrics') {
        const editingIdForCheck = advancedParamModalState.editingId;
        if (key === 'colorsMode') {
            showToast('colorsMode 请在 Multi 区域使用“启用多歌手颜色解析”开关，或使用 Colors+Multi 组合。', 'error');
            return;
        }
        if (editingIdForCheck === null) {
            const catalogEntry = getAdvancedParamEntry('lyrics', key);
            if (catalogEntry && catalogEntry.key !== '__custom__'
                && !isAdvancedParamAvailableForBranch(key, getCurrentLyricsTemplateValue())) {
                showToast('该参数在当前 LyricsKai 分支中不生效，请切换分支后再添加。', 'error');
                return;
            }
        }
    }
    const entry = getAdvancedParamEntry(cardType, rawKey);
    let value;
    if (entry && entry.type === 'select') {
        value = document.getElementById('advancedParamValueSelect').value;
    } else if (entry && entry.type === 'textarea') {
        value = document.getElementById('advancedParamValueTextarea').value;
    } else {
        value = document.getElementById('advancedParamValueInput').value;
    }
    value = (value || '').trim();
    if (!value) {
        showToast('请输入参数值！', 'error');
        return;
    }
    const editingId = advancedParamModalState.editingId;
    const duplicate = (advancedParamState[cardType] || []).some(item =>
        item.key === key && (editingId === null || String(item.id) !== String(editingId))
    );
    if (duplicate) {
        showToast('该参数已存在，请直接编辑已有参数！', 'error');
        return;
    }
    if (editingId !== null) {
        const item = (advancedParamState[cardType] || []).find(i => String(i.id) === String(editingId));
        if (item) {
            item.key = key;
            item.value = value;
        }
    } else {
        advancedParamState[cardType].push({ id: advancedParamItemId++, key, value });
    }
    renderAdvancedParamsList(cardType);
    closeAdvancedParamModal();
}

function parseLegacyExtraParams(text) {
    const items = [];
    (text || '').split('\n').forEach(line => {
        const trimmed = line.trim();
        if (!trimmed) return;
        const eqIndex = trimmed.indexOf('=');
        if (eqIndex > 0) {
            const key = trimmed.slice(0, eqIndex).trim();
            const value = trimmed.slice(eqIndex + 1).trim();
            if (key && value) items.push({ key, value });
        }
    });
    return items;
}

function buildLegacyIntroAdvancedParams(formData) {
    const inputs = formData.inputs || {};
    const selects = formData.selects || {};
    const items = [];
    const add = (key, value) => {
        if (value !== undefined && value !== null && String(value).trim() !== '') {
            items.push({ key, value: String(value).trim() });
        }
    };
    add('lbgcolor', inputs.introLbgColor);
    add('ltcolor', inputs.introLtColor);
    add('rbdcolor', inputs.introRbdColor);
    add('LDC', selects.introLdc);
    if (selects.introLdc === 'Authorized' || selects.introLdc === '授权') {
        add('author', inputs.introLdcAuthor);
        add('anchor', inputs.introLdcAnchor);
        add('授权信息', inputs.introLdcAuthInfo);
    }
    if (selects.introVocalistMode && selects.introVocalistMode !== 'group') {
        items.push({ key: '__introVocalistMode', value: selects.introVocalistMode });
    }
    if (selects.introHideMode && selects.introHideMode !== 'auto') {
        items.push({ key: '__introHideMode', value: selects.introHideMode });
    }
    parseLegacyExtraParams(inputs.introExtraParams).forEach(param => {
        if (!items.some(item => item.key === param.key)) items.push(param);
    });
    return items;
}

function buildLegacyLyricsAdvancedParams(formData) {
    const inputs = formData.inputs || {};
    const checkboxes = formData.checkboxes || {};
    const items = [];
    const add = (key, value) => {
        if (value !== undefined && value !== null && String(value).trim() !== '') {
            items.push({ key, value: String(value).trim() });
        }
    };
    add('width', inputs.lyricsWidth);
    add('llang', inputs.lyricsLanguageTag);
    add('rlang', inputs.lyricsRlang);
    add('lstyle', inputs.lyricsLstyle);
    add('rstyle', inputs.lyricsRstyle);
    add('containerstyle', inputs.lyricsContainerstyle);
    if (checkboxes.lyricsHasRuby) add('hasRuby', '1');
    if (checkboxes.lyricsOverride) add('override', '1');
    add('templatestyles', inputs.lyricsTemplateStyles);
    add('colors', inputs.lyricsColors);
    add('charas', inputs.lyricsCharas);
    if (checkboxes.lyricsTraColors) add('traColors', 'on');
    if (checkboxes.lyricsCharaBlock) add('charaBlock', 'on');
    add('chorusName', inputs.lyricsChorusName);
    add('groupName', inputs.lyricsGroupName);
    if (checkboxes.outputPhotransButton) items.push({ key: '__photransButton', value: '1' });
    parseLegacyExtraParams(inputs.lyricsExtraParams).forEach(param => {
        if (!items.some(item => item.key === param.key)) items.push(param);
    });
    return items;
}

function restoreAdvancedParams(formData) {
    const introItems = Array.isArray(formData.introAdvancedParams)
        ? formData.introAdvancedParams
        : buildLegacyIntroAdvancedParams(formData);
    const lyricsItems = Array.isArray(formData.lyricsAdvancedParams)
        ? formData.lyricsAdvancedParams
        : buildLegacyLyricsAdvancedParams(formData);
    loadAdvancedParams('intro', introItems);
    loadAdvancedParams('lyrics', lyricsItems);
    loadAdvancedParams('songbox', Array.isArray(formData.songboxAdvancedParams) ? formData.songboxAdvancedParams : []);
}

function isTransientControl(element) {
    if (!element) return true;
    if (element.id === 'output') return true;
    return !!element.closest('.modal-overlay');
}

function syncOpenLyricsEditorsToMain() {
    const originalModal = document.getElementById('lyricsOriginalEditorModal');
    const originalEditor = document.getElementById('originalEditorTextarea');
    if (originalModal && originalModal.style.display !== 'none' && originalEditor) {
        const mainOriginal = document.getElementById('lyricsOriginal');
        if (mainOriginal && mainOriginal.value !== originalEditor.value) {
            syncingOriginalEditorToMain = true;
            try {
                mainOriginal.value = originalEditor.value;
                mainOriginal.dispatchEvent(new Event('input', { bubbles: true }));
            } finally {
                syncingOriginalEditorToMain = false;
            }
        }
        const furiganaModal = document.getElementById('fullscreenOriginalFurigana');
        const furiganaMain = document.getElementById('useFurigana');
        if (furiganaModal && furiganaMain && furiganaMain.checked !== furiganaModal.checked) {
            furiganaMain.checked = furiganaModal.checked;
            furiganaMain.dispatchEvent(new Event('change', { bubbles: true }));
        }
        const assistModal = document.getElementById('fullscreenOriginalPhotransAssist');
        const assistMain = document.getElementById('photransAssistEnabled');
        if (assistModal && assistMain && assistMain.checked !== assistModal.checked) {
            assistMain.checked = assistModal.checked;
            assistMain.dispatchEvent(new Event('change', { bubbles: true }));
        }
    }
    const translatedModal = document.getElementById('lyricsTranslatedEditorModal');
    const translatedEditor = document.getElementById('translatedEditorTextarea');
    if (translatedModal && translatedModal.style.display !== 'none' && translatedEditor) {
        syncTranslatedEditorToMain();
    }
    const photransModal = document.getElementById('lyricsPhotransEditorModal');
    const photransEditor = document.getElementById('photransEditorTextarea');
    if (photransModal && photransModal.style.display !== 'none' && photransEditor) {
        const mainPhotrans = document.getElementById('lyricsPhotrans');
        if (mainPhotrans && mainPhotrans.value !== photransEditor.value) {
            syncingPhotransEditorToMain = true;
            try {
                mainPhotrans.value = photransEditor.value;
                mainPhotrans.dispatchEvent(new Event('input', { bubbles: true }));
            } finally {
                syncingPhotransEditorToMain = false;
            }
        }
    }
}

function saveFormData() {
    syncOpenLyricsEditorsToMain();
    const formData = {
        version: VOCASCRIBE_VERSION,
        timestamp: Date.now(),
        autoSaveEnabled: document.getElementById('autoSaveEnabled')?.checked || false,
        inputs: {},
        checkboxes: {},
        selects: {},
        producerList: getProducerData(),
        staffList: getStaffData(),
        mvList: getMvData(),
        vocalistList: getVocalistData(),
        otherSubmissionsList: getOtherSubmissionsData(),
        otherAlbumsList: getOtherAlbumsData(),
        extraSections: getExtraSectionsData(),
        additionalTemplates: getAdditionalTemplatesData(),
        topTemplates: getTopTemplatesData(),
        tabsVersions: getTabsVersionsData(),
        additionalCategories: getAdditionalCategoriesData(),
        lyricsMultiVersions: getLyricsMultiVersionsData(),
        introAdvancedParams: getAdvancedParamsData('intro'),
        lyricsAdvancedParams: getAdvancedParamsData('lyrics'),
        songboxAdvancedParams: getAdvancedParamsData('songbox')
    };

    document.querySelectorAll('input[type="text"], input[type="date"], input[type="color"], input[type="range"], textarea').forEach(input => {
        if (!input.id || isTransientControl(input)) return;
        formData.inputs[input.id] = input.value;
    });

    document.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
        if (!checkbox.id || isTransientControl(checkbox)) return;
        formData.checkboxes[checkbox.id] = checkbox.checked;
    });

    document.querySelectorAll('select').forEach(select => {
        if (!select.id || isTransientControl(select)) return;
        formData.selects[select.id] = select.value;
    });

    document.querySelectorAll('input[type="radio"]').forEach(radio => {
        if (isTransientControl(radio)) return;
        if (radio.checked) {
            formData.inputs[radio.name] = radio.value;
        }
    });

    try {
        localStorage.setItem('vocaScribeFormData', JSON.stringify(formData));
        return true;
    } catch (e) {
        console.error('Failed to save form data:', e);
        showToast('暂存失败：浏览器存储空间不足或不可用', 'error');
        return false;
    }
}

function restoreFormData() {
    const saved = localStorage.getItem('vocaScribeFormData');
    if (!saved) return false;

    try {
        const formData = JSON.parse(saved);
        
        // 恢复自动保存开关状态
        if (formData.autoSaveEnabled !== undefined) {
            const autoSaveCheckbox = document.getElementById('autoSaveEnabled');
            if (autoSaveCheckbox) {
                autoSaveCheckbox.checked = formData.autoSaveEnabled;
            }
        }
        
        Object.entries(formData.inputs || {}).forEach(([id, value]) => {
            if (id === 'imageCreatorType') return;
            const element = document.getElementById(id);
            if (element && element.type !== 'radio' && !isTransientControl(element)) {
                element.value = value;
            }
        });

        Object.entries(formData.checkboxes || {}).forEach(([id, checked]) => {
            if (!id) return;
            const element = document.getElementById(id);
            if (element && !isTransientControl(element)) {
                element.checked = checked;
            }
        });

        Object.entries(formData.selects || {}).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element && !isTransientControl(element)) {
                element.value = value;
            }
        });

        const imageInfoModeSelect = document.getElementById('imageInfoMode');
        if (imageInfoModeSelect && !(formData.selects && formData.selects.imageInfoMode)) {
            const legacyCustomImageInfo = (formData.inputs && formData.inputs.customImageInfo || '').trim();
            const legacyCreatorType = formData.inputs && formData.inputs.imageCreatorType;
            if (legacyCustomImageInfo) {
                imageInfoModeSelect.value = 'custom';
            } else if (legacyCreatorType === 'illustrator' || legacyCreatorType === 'animator') {
                imageInfoModeSelect.value = legacyCreatorType;
            }
        }

        const lyricsTemplateSelect = document.getElementById('lyricsTemplate');
        if (lyricsTemplateSelect && (!formData.selects || formData.selects.lyricsTemplate === undefined)) {
            const oldMultiSinger = formData.checkboxes && formData.checkboxes.multiSingerLyrics;
            lyricsTemplateSelect.value = oldMultiSinger ? 'LyricsKai/colors' : 'LyricsKai';
        }

        // 旧版暂存数据兼容：只有自定义颜色文本而没有新开关时，自动启用并切换到高级输入
        if (formData.inputs && formData.inputs.customColor &&
            (!formData.checkboxes || formData.checkboxes.customColorEnabled === undefined)) {
            const enabledCheckbox = document.getElementById('customColorEnabled');
            const advancedCheckbox = document.getElementById('customColorAdvanced');
            if (enabledCheckbox) enabledCheckbox.checked = true;
            if (advancedCheckbox) advancedCheckbox.checked = true;
        }

        // 兼容旧版色盘数据：缺少 HEX 文本框或透明度时补齐显示，并同步滑块数值
        ['Bg', 'Text'].forEach(suffix => {
            const colorInput = document.getElementById(`customColor${suffix}`);
            const hexInput = document.getElementById(`customColor${suffix}Hex`);
            const alphaSlider = document.getElementById(`customColor${suffix}Alpha`);
            const alphaValueLabel = document.getElementById(`customColor${suffix}AlphaValue`);
            if (colorInput) {
                const normalized = normalizeHexColor(colorInput.value);
                if (normalized) colorInput.value = normalized;
                if (hexInput && (!formData.inputs || formData.inputs[`customColor${suffix}Hex`] === undefined)) {
                    hexInput.value = colorInput.value.replace(/^#/, '').toUpperCase();
                }
            }
            if (alphaSlider && alphaValueLabel) {
                alphaValueLabel.value = `${alphaSlider.value}%`;
            }
        });

        if (Array.isArray(formData.producerList)) {
            initProducerList();
            formData.producerList.forEach(producer => addProducerItem(producer));
        }
        if (formData.checkboxes && formData.checkboxes.producerEntryNameDifferent === undefined && formData.inputs && (formData.inputs.producerEntryName || '').trim()) {
            const legacyEntryDifferent = document.getElementById('producerEntryNameDifferent');
            if (legacyEntryDifferent) legacyEntryDifferent.checked = true;
        }
        if (formData.checkboxes && formData.checkboxes.titleReplacement === undefined && formData.selects && (formData.selects.titleReplacement === 'original' || formData.selects.titleReplacement === 'english')) {
            const legacyTitleReplacement = document.getElementById('titleReplacement');
            if (legacyTitleReplacement) legacyTitleReplacement.checked = true;
        }
        if (!formData.inputs || formData.inputs.producerNationalityPrevious === undefined) {
            const legacyNationalityPrevious = document.getElementById('producerNationalityPrevious');
            if (legacyNationalityPrevious) legacyNationalityPrevious.value = '日本';
        }
        if (!formData.inputs || formData.inputs.songLanguagePrevious === undefined) {
            const legacySongLanguagePrevious = document.getElementById('songLanguagePrevious');
            if (legacySongLanguagePrevious) legacySongLanguagePrevious.value = '日语';
        }
        if (!formData.inputs || formData.inputs.songTypePrevious === undefined) {
            const legacySongTypePrevious = document.getElementById('songTypePrevious');
            if (legacySongTypePrevious) legacySongTypePrevious.value = '原创';
        }

        if (Array.isArray(formData.staffList)) {
            const staffList = document.getElementById('staffList');
            if (formData.staffList.length === 0) {
                initStaffList();
            } else {
                staffList.innerHTML = '';
                formData.staffList.forEach(staff => {
                    addStaffItem(staff.role || '');
                    const items = staffList.querySelectorAll('.staff-item');
                    const lastItem = items[items.length - 1];
                    if (lastItem) {
                        lastItem.querySelector('[data-field="name"]').value = staff.name || '';
                        lastItem.querySelector('[data-field="lj"]').checked = !!staff.lj;
                    }
                });
            }
        }

        if (Array.isArray(formData.mvList)) {
            const mvList = document.getElementById('mvList');
            initMvList();
            formData.mvList.forEach(mv => {
                if (mv.isOriginal) {
                    const originalIdInput = mvList.querySelector('.mv-item-original [data-field="mvId"]');
                    if (originalIdInput) originalIdInput.value = mv.id || '';
                    return;
                }
                addMvVersionItem();
                const items = mvList.querySelectorAll('.mv-item');
                const lastItem = items[items.length - 1];
                if (lastItem) {
                    const versionInput = lastItem.querySelector('[data-field="mvVersion"]');
                    if (versionInput) versionInput.value = mv.version || '';
                    const idInput = lastItem.querySelector('[data-field="mvId"]');
                    if (idInput) idInput.value = mv.id || '';
                    const extraParamsInput = lastItem.querySelector('[data-field="mvExtraParams"]');
                    if (extraParamsInput) extraParamsInput.value = mv.extraParams || '';
                }
            });
        }

        loadVocalistList(Array.isArray(formData.vocalistList) ? formData.vocalistList : []);

        if (Array.isArray(formData.otherSubmissionsList)) {
            const list = document.getElementById('otherSubmissionsList');
            list.innerHTML = '';
            formData.otherSubmissionsList.forEach(submission => {
                addOtherSubmissionItem();
                const items = list.querySelectorAll('.other-submission-item');
                const lastItem = items[items.length - 1];
                if (lastItem) {
                    const platformSelect = lastItem.querySelector('[data-field="platform"]');
                    if (platformSelect) platformSelect.value = submission.platform || 'nnd';
                    const idInput = lastItem.querySelector('[data-field="id"]');
                    if (idInput) idInput.value = submission.id || '';
                    const dateInput = lastItem.querySelector('[data-field="date"]');
                    if (dateInput) dateInput.value = submission.date || '';
                    const datePicker = lastItem.querySelector('[data-field="date-picker"]');
                    const dateParts = parseDateParts(submission.date || '');
                    if (datePicker && dateParts) {
                        datePicker.value = `${dateParts.year}-${dateParts.month}-${dateParts.day}`;
                    }
                    const versionInput = lastItem.querySelector('[data-field="version"]');
                    if (versionInput) versionInput.value = submission.version || '';
                    const deletedCheckbox = lastItem.querySelector('[data-field="deleted"]');
                    if (deletedCheckbox) deletedCheckbox.checked = !!submission.deleted;
                    const finalViewInput = lastItem.querySelector('[data-field="final-view"]');
                    if (finalViewInput) finalViewInput.value = submission.finalView || '';
                    const finalViewKeySelect = lastItem.querySelector('[data-field="final-view-key"]');
                    if (finalViewKeySelect) finalViewKeySelect.value = submission.finalViewKey || '再生';
                    const extraClassInput = lastItem.querySelector('[data-field="extra-class"]');
                    if (extraClassInput) extraClassInput.value = submission.extraClass || '';
                    const extraParamsInput = lastItem.querySelector('[data-field="extra-params"]');
                    if (extraParamsInput) extraParamsInput.value = submission.extraParams || '';
                    const finalViewGroup = lastItem.querySelector('[data-final-view-group]');
                    if (finalViewGroup) {
                        finalViewGroup.style.display = submission.deleted ? 'flex' : 'none';
                    }
                }
            });
        }

        if (Array.isArray(formData.otherAlbumsList)) {
            const list = document.getElementById('otherAlbumsList');
            list.innerHTML = '';
            formData.otherAlbumsList.forEach(album => {
                addOtherAlbumItem();
                const items = list.querySelectorAll('.other-submission-item');
                const lastItem = items[items.length - 1];
                if (lastItem) {
                    const nameInput = lastItem.querySelector('[data-field="albumName"]');
                    if (nameInput) nameInput.value = album.name || '';
                    const ljCheckbox = lastItem.querySelector('[data-field="albumLj"]');
                    if (ljCheckbox) ljCheckbox.checked = !!album.lj;
                }
            });
        }

        if (Array.isArray(formData.extraSections)) {
            initExtraSectionsList();
            formData.extraSections.forEach(section => addExtraSectionItem(section));
        }

        initTopTemplatesList();
        if (Array.isArray(formData.topTemplates)) {
            formData.topTemplates.forEach(template => addTopTemplateItem(template));
        } else if (formData.inputs && typeof formData.inputs.topTemplates === 'string') {
            formData.inputs.topTemplates.split(/\r?\n/).map(line => line.trim()).filter(Boolean).forEach(line => {
                const separatorIndex = line.indexOf('|');
                if (separatorIndex >= 0) addTopTemplateItem({ name: line.slice(0, separatorIndex).trim(), params: line.slice(separatorIndex + 1).trim() });
                else addTopTemplateItem({ name: line, params: '' });
            });
        }

        if (Array.isArray(formData.tabsVersions)) {
            loadTabsVersionList(formData.tabsVersions);
        } else {
            initTabsVersionList();
        }

        if (Array.isArray(formData.additionalTemplates)) {
            initAdditionalTemplatesList();
            formData.additionalTemplates.forEach(template => addAdditionalTemplateItem(template));
        } else if (formData.inputs && typeof formData.inputs.additionalTemplates === 'string') {
            initAdditionalTemplatesList();
            formData.inputs.additionalTemplates.split(/\r?\n/).map(line => line.trim()).filter(Boolean).forEach(line => {
                const separatorIndex = line.indexOf('|');
                if (separatorIndex >= 0) {
                    addAdditionalTemplateItem({ name: line.slice(0, separatorIndex).trim(), params: line.slice(separatorIndex + 1).trim() });
                } else {
                    addAdditionalTemplateItem({ name: line, params: '' });
                }
            });
        }

        if (Array.isArray(formData.additionalCategories)) {
            initAdditionalCategoriesList();
            formData.additionalCategories.forEach(category => addAdditionalCategoryItem(String(category || '').trim(), true));
        } else if (formData.inputs && typeof formData.inputs.additionalCategories === 'string') {
            initAdditionalCategoriesList();
            formData.inputs.additionalCategories.split(/\r?\n/).map(line => line.trim()).filter(Boolean).forEach(line => {
                addAdditionalCategoryItem(line, true);
            });
        }

        restoreAdvancedParams(formData);

        lyricsMultiModeActive = false;
        lyricsMultiModeInitialized = false;
        restoreLyricsMultiVersions(Array.isArray(formData.lyricsMultiVersions) ? formData.lyricsMultiVersions : []);

        syncFormUI();
        scheduleFormLayout();

        return true;
    } catch (e) {
        console.error('Failed to restore form data:', e);
        return false;
    }
}

function clearSavedFormData() {
    localStorage.removeItem('vocaScribeFormData');
}

let saveTimer = null;

function startAutoSave() {
    if (saveTimer) clearInterval(saveTimer);
    // 只在 autoSaveEnabled 为 true 时才启动自动保存
    const autoSaveEnabled = document.getElementById('autoSaveEnabled')?.checked || false;
    if (!autoSaveEnabled) return;
    
    saveTimer = setInterval(() => {
        saveFormData();
        const now = new Date();
        const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
        showToast(`表单已于 ${timeStr} 自动暂存`);
    }, 60000);
}

function stopAutoSave() {
    if (saveTimer) clearInterval(saveTimer);
    saveTimer = null;
}

function toggleAutoSave() {
    const autoSaveEnabled = document.getElementById('autoSaveEnabled')?.checked || false;
    if (autoSaveEnabled) {
        startAutoSave();
    } else {
        stopAutoSave();
    }
    // 保存开关状态到本地存储
    saveFormData();
}

let formColumnsContainer = null;
let formSectionElements = [];
let formLayoutFrame = null;
let formLayoutInitialized = false;
let formLayoutResizeObserver = null;
let formColumnAssignments = new Map();
let currentFormColumnCount = 0;

function getFormColumnCount(containerWidth) {
    if (window.innerWidth < 1200) return 1;
    const minColumnWidth = 430;
    const gap = 20;
    if (containerWidth >= minColumnWidth * 3 + gap * 2) return 3;
    if (containerWidth >= minColumnWidth * 2 + gap) return 2;
    return 1;
}

function getGreedyColumnAssignments(heights, columnCount, gap) {
    const totals = new Array(columnCount).fill(0);
    const assignments = new Array(heights.length);
    heights.forEach((height, index) => {
        let target = 0;
        for (let i = 1; i < columnCount; i++) {
            if (totals[i] < totals[target]) target = i;
        }
        totals[target] += height + gap;
        assignments[index] = target;
    });
    return assignments;
}

function createFormColumnNodes(columnCount) {
    const columns = [];
    for (let i = 0; i < columnCount; i++) {
        const column = document.createElement('div');
        column.className = 'form-column';
        column.dataset.columnIndex = String(i);
        columns.push(column);
    }
    return columns;
}

function setFormGridColumnCount(columnCount) {
    if (!formColumnsContainer) return;
    formColumnsContainer.style.gridTemplateColumns = columnCount === 1
        ? 'minmax(0, 1fr)'
        : `repeat(${columnCount}, minmax(0, 1fr))`;
}

function applyCachedFormColumnLayout(columnCount, assignments) {
    const scrollX = window.scrollX || window.pageXOffset || 0;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const formActions = formColumnsContainer.querySelector(':scope > .form-actions');
    if (formActions) formActions.remove();
    const columns = createFormColumnNodes(columnCount);
    formColumnsContainer.replaceChildren(...columns);
    setFormGridColumnCount(columnCount);
    formSectionElements.forEach((section, index) => {
        let targetColumn = assignments && Number.isInteger(assignments[index]) ? assignments[index] : 0;
        if (targetColumn < 0 || targetColumn >= columnCount) targetColumn = 0;
        columns[targetColumn].appendChild(section);
    });
    if (formActions) formColumnsContainer.appendChild(formActions);
    currentFormColumnCount = columnCount;
    if (Math.abs((window.scrollX || 0) - scrollX) > 1 || Math.abs((window.scrollY || 0) - scrollY) > 1) {
        window.scrollTo(scrollX, scrollY);
    }
}

function computeAndApplyFormColumnLayout(columnCount) {
    const scrollX = window.scrollX || window.pageXOffset || 0;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const formActions = formColumnsContainer.querySelector(':scope > .form-actions');
    if (formActions) formActions.remove();
    const columns = createFormColumnNodes(columnCount);
    formColumnsContainer.replaceChildren(...columns);
    setFormGridColumnCount(columnCount);
    let assignments;
    if (columnCount === 1) {
        assignments = formSectionElements.map(() => 0);
        columns[0].append(...formSectionElements);
    } else {
        // 在目标列宽下测量每张卡片高度，按当前最短列依次分配
        formSectionElements.forEach(section => columns[0].appendChild(section));
        const heights = formSectionElements.map(section => section.getBoundingClientRect().height);
        assignments = getGreedyColumnAssignments(heights, columnCount, 20);
        formSectionElements.forEach((section, index) => {
            columns[assignments[index]].appendChild(section);
        });
    }
    if (formActions) formColumnsContainer.appendChild(formActions);
    formColumnAssignments.set(columnCount, assignments.slice());
    currentFormColumnCount = columnCount;
    if (Math.abs((window.scrollX || 0) - scrollX) > 1 || Math.abs((window.scrollY || 0) - scrollY) > 1) {
        window.scrollTo(scrollX, scrollY);
    }
}

function tryAdoptExistingSingleColumnLayout() {
    if (currentFormColumnCount !== 0) return false;
    const existingColumns = [...formColumnsContainer.querySelectorAll(':scope > .form-column')];
    if (existingColumns.length !== 1) return false;
    const singleColumn = existingColumns[0];
    if (!formSectionElements.every(section => section.parentElement === singleColumn)) return false;
    if ([...singleColumn.children].some(child => !child.classList.contains('form-section'))) return false;
    setFormGridColumnCount(1);
    if (!formColumnAssignments.has(1)) {
        formColumnAssignments.set(1, formSectionElements.map(() => 0));
    }
    currentFormColumnCount = 1;
    return true;
}

function layoutFormColumns(force = false) {
    formLayoutFrame = null;
    if (!formColumnsContainer || formSectionElements.length === 0) return;
    const containerWidth = formColumnsContainer.clientWidth;
    if (!containerWidth) return;
    const columnCount = getFormColumnCount(containerWidth);
    if (currentFormColumnCount === 0 && columnCount === 1 && tryAdoptExistingSingleColumnLayout()) {
        return;
    }
    if (!force && columnCount === currentFormColumnCount) return;
    const cachedAssignments = formColumnAssignments.get(columnCount);
    if (cachedAssignments && cachedAssignments.length === formSectionElements.length) {
        applyCachedFormColumnLayout(columnCount, cachedAssignments);
    } else {
        computeAndApplyFormColumnLayout(columnCount);
    }
}

function rebalanceFormColumns() {
    if (!formColumnsContainer || formSectionElements.length === 0) return;
    const containerWidth = formColumnsContainer.clientWidth;
    if (!containerWidth) return;
    const columnCount = getFormColumnCount(containerWidth);
    computeAndApplyFormColumnLayout(columnCount);
}

function scheduleFormLayout() {
    if (formLayoutFrame !== null) return;
    formLayoutFrame = requestAnimationFrame(() => layoutFormColumns());
}

function initFormColumnLayout() {
    if (formLayoutInitialized) return;
    const container = document.querySelector('.form-columns');
    if (!container) return;
    const sections = [...container.querySelectorAll('.form-section')];
    if (sections.length === 0) return;
    formColumnsContainer = container;
    formSectionElements = sections;
    formLayoutInitialized = true;
    layoutFormColumns(true);
    window.addEventListener('resize', scheduleFormLayout);
    window.addEventListener('load', scheduleFormLayout);
    setTimeout(scheduleFormLayout, 120);
    setTimeout(scheduleFormLayout, 500);
    if (typeof ResizeObserver !== 'undefined') {
        let lastObservedWidth = container.clientWidth || 0;
        formLayoutResizeObserver = new ResizeObserver(function () {
            const width = formColumnsContainer ? formColumnsContainer.clientWidth : 0;
            if (Math.abs(width - lastObservedWidth) < 0.5) return;
            lastObservedWidth = width;
            scheduleFormLayout();
        });
        formLayoutResizeObserver.observe(container);
    }
}

function toggleOutputPanel(forceCollapsed) {
    const collapsed = typeof forceCollapsed === 'boolean'
        ? forceCollapsed
        : !document.body.classList.contains('output-collapsed');
    document.body.classList.toggle('output-collapsed', collapsed);
    const toggleBtn = document.getElementById('outputPanelToggle');
    if (toggleBtn) {
        toggleBtn.setAttribute('aria-expanded', String(!collapsed));
        toggleBtn.title = collapsed ? '展开输出卡片' : '收起输出卡片';
    }
    const icon = document.getElementById('outputHandleIcon');
    const label = document.getElementById('outputHandleLabel');
    if (icon) icon.textContent = collapsed ? '‹' : '›';
    if (label) label.textContent = collapsed ? '展开' : '收起';
    scheduleFormLayout();
    setTimeout(scheduleFormLayout, 320);
}

function openImageUpload() {
    const imageName = getFormValue('imageName');
    const baseUrl = 'https://voca.wiki/index.php?title=Special:Upload';
    const url = imageName ? `${baseUrl}&wpDestFile=${encodeURIComponent(imageName)}` : baseUrl;
    window.open(url, '_blank');
}

function jumpToSongPage() {
    const translated = getFormValue('songNameTranslated');
    const english = getFormValue('songNameEnglish');
    const original = getFormValue('songNameOriginal');
    let title = '';
    let fallbackToast = '';
    if (translated) {
        title = translated;
    } else if (english) {
        title = english;
        fallbackToast = '未填写歌曲译名，已改用英文名称跳转。';
    } else if (original) {
        title = original;
        fallbackToast = '未填写歌曲译名和英文名称，已改用歌曲原名跳转。';
    } else {
        showToast('请先填写歌曲名称！', 'error');
        return;
    }
    if (fallbackToast) showToast(fallbackToast);
    window.open(`https://voca.wiki/index.php?title=${encodeURIComponent(title)}&action=edit`, '_blank');
}

document.addEventListener('DOMContentLoaded', function() {
    initTheme();
    // 动态设置页脚版本号
    const versionElement = document.getElementById('vocaloid-version');
    if (versionElement) {
        versionElement.textContent = VOCASCRIBE_VERSION;
    }

    const generateBtn = document.getElementById('generateBtn');
    const clearBtn = document.getElementById('clearBtn');
    const saveBtn = document.getElementById('saveBtn');
    const copyOutputBtn = document.getElementById('copyOutputBtn');
    const output = document.getElementById('output');

    initProducerList();
    initExtraSectionsList();
    initAdditionalTemplatesList();
    initTopTemplatesList();
    initAdditionalCategoriesList();
    initTabsVersionList();
    initStaffList();
    initDatePickers();
    initPhotransSelectionBubble();
    initLyricsEditors();
    updateLyricsLineCount();
    initMvList();
    initVocalistList();
    initOtherSubmissionsList();
    initPlatformCheckboxes();
    initFormColumnLayout();
    toggleEnglishNameField();
    toggleCustomColor();
    toggleAlbumSongMode();
    toggleAlbumSongBilibiliMode();
    toggleTabsMode();
    toggleRemoveReferencesOption();
    document.addEventListener('input', toggleRemoveReferencesOption);
    document.addEventListener('change', toggleRemoveReferencesOption);

    const hasSavedData = localStorage.getItem('vocaScribeFormData');
    if (hasSavedData) {
        setTimeout(() => {
            let savedData;
            try {
                savedData = JSON.parse(hasSavedData);
            } catch (e) {
                savedData = null;
            }
            
            // 先检查版本号是否匹配
            const savedVersion = savedData ? savedData.version : null;
            if (savedVersion === VOCASCRIBE_VERSION) {
                // 正常询问是否恢复表单
                if (confirm('检测到上次未完成的表单数据，是否恢复？')) {
                    if (restoreFormData()) {
                        startAutoSave();
                        showToast('表单数据已恢复');
                    } else {
                        showToast('表单数据恢复失败，请重新填写。', 'error');
                    }
                } else {
                    clearSavedFormData();
                }
            } else {
                // 版本不同，提示更新并清除历史数据
                alert('VocaScribe 已更新！\n\n自动保存开关已默认关闭。\nTips: 即使不进行每分钟自动保存，在生成 WikiText 时也会自动保存。');
                clearSavedFormData();
            }
        }, 500);
    }

    // 绑定自动保存开关事件
    const autoSaveCheckbox = document.getElementById('autoSaveEnabled');
    if (autoSaveCheckbox) {
        autoSaveCheckbox.addEventListener('change', toggleAutoSave);
    }
    
    startAutoSave();

    generateBtn.addEventListener('click', function() {
        // 强制保存一次表单
        saveFormData();
        generateWikiText();
    });
    const generateBtnBottom = document.getElementById('generateBtnBottom');
    if (generateBtnBottom) {
        generateBtnBottom.addEventListener('click', function() {
            toggleOutputPanel(false);
            // 强制保存一次表单
            saveFormData();
            generateWikiText();
        });
    }
    copyOutputBtn.addEventListener('click', function() {
        // 强制保存一次表单
        saveFormData();
        copyToClipboard(output.value);
    });
    clearBtn.addEventListener('click', clearForm);
    saveBtn.addEventListener('click', function() {
        if (saveFormData()) {
            showToast('表单已暂存');
        }
    });
});

function toggleAlbumSongMode() {
    const isAlbumSong = document.getElementById('isAlbumSong').checked;
    const platformContainer = document.getElementById('platformInputsContainer');
    const albumSongContainer = document.getElementById('albumSongContainer');
    const albumNameGroup = document.getElementById('albumNameGroup');
    const albumRequiredMark = document.getElementById('albumRequiredMark');
    const albumReleaseDateGroup = document.getElementById('albumReleaseDateGroup');
    const albumReleaseDateRequiredMark = document.getElementById('albumReleaseDateRequiredMark');
    const mvGroup = document.getElementById('mvGroup');

    if (isAlbumSong) {
        platformContainer.style.display = 'none';
        albumSongContainer.style.display = 'block';
        albumNameGroup.classList.add('required');
        albumRequiredMark.style.display = 'inline';
        albumReleaseDateGroup.classList.add('required');
        albumReleaseDateRequiredMark.style.display = 'inline';
        // 检查是否勾选了"网易云没有这首歌"，如果是则显示MV部分
        toggleAlbumSongBilibiliMode();
    } else {
        platformContainer.style.display = 'block';
        albumSongContainer.style.display = 'none';
        albumNameGroup.classList.remove('required');
        albumRequiredMark.style.display = 'none';
        albumReleaseDateGroup.classList.remove('required');
        albumReleaseDateRequiredMark.style.display = 'none';
        mvGroup.style.display = 'block';
        document.getElementById('music163NotFound').checked = false;
    }
    togglePlatformInputs();
    updateOtherSubmissionsPlacement();
}

function updateOtherSubmissionsPlacement() {
    const isAlbumSong = document.getElementById('isAlbumSong').checked;
    const mvGroup = document.getElementById('mvGroup');
    const list = document.getElementById('otherSubmissionsList');
    const addGroup = document.getElementById('addOtherSubmissionGroup');
    if (!mvGroup || !list || !addGroup) return;
    const parent = mvGroup.parentNode;
    if (!parent) return;
    if (isAlbumSong) {
        // 专辑曲：保持 MV → 其它稿件列表 → 添加按钮 的下置顺序
        parent.insertBefore(list, mvGroup.nextSibling);
        parent.insertBefore(addGroup, list.nextSibling);
    } else {
        // 非专辑曲：其它稿件列表与添加按钮移至歌曲 MV 上方
        parent.insertBefore(list, mvGroup);
        parent.insertBefore(addGroup, mvGroup);
    }
}

function toggleAlbumSongBilibiliMode() {
    const isAlbumSong = document.getElementById('isAlbumSong').checked;
    const notFound = document.getElementById('music163NotFound').checked;
    const albumSongInputGroup = document.getElementById('albumSongInputGroup');
    const mvGroup = document.getElementById('mvGroup');
    
    if (!isAlbumSong) {
        // 不是专辑曲模式，确保mvGroup显示
        mvGroup.style.display = 'block';
        return;
    }
    
    // 是专辑曲模式
    if (notFound) {
        albumSongInputGroup.style.display = 'none';
        mvGroup.style.display = 'block';
    } else {
        albumSongInputGroup.style.display = 'block';
        mvGroup.style.display = 'none';
    }
}

function extractMusic163Id(link) {
    if (!link) return null;
    
    const urlParams = new URLSearchParams(link.split('?')[1]);
    const id = urlParams.get('id');
    
    if (id && /^\d+$/.test(id)) {
        return id;
    }
    
    const match = link.match(/song\/(\d+)/);
    if (match) {
        return match[1];
    }
    
    return null;
}

function initPlatformCheckboxes() {
    const hasNiconico = document.getElementById('hasNiconico');
    const hasBilibili = document.getElementById('hasBilibili');
    const hasYouTube = document.getElementById('hasYouTube');
    
    if (hasNiconico) {
        hasNiconico.addEventListener('change', togglePlatformInputs);
    }
    if (hasBilibili) {
        hasBilibili.addEventListener('change', togglePlatformInputs);
    }
    if (hasYouTube) {
        hasYouTube.addEventListener('change', togglePlatformInputs);
    }
    
    togglePlatformInputs();
}

function togglePlatformInputs() {
    const hasNiconico = document.getElementById('hasNiconico').checked;
    const hasBilibili = document.getElementById('hasBilibili').checked;
    const hasYouTube = document.getElementById('hasYouTube').checked;
    
    const niconicoGroup = document.getElementById('niconicoInputGroup');
    const bilibiliGroup = document.getElementById('bilibiliInputGroup');
    const youtubeGroup = document.getElementById('youtubeInputGroup');
    const mvGroup = document.getElementById('mvGroup');
    
    if (niconicoGroup) {
        niconicoGroup.style.display = hasNiconico ? 'block' : 'none';
    }
    if (bilibiliGroup) {
        bilibiliGroup.style.display = hasBilibili ? 'block' : 'none';
    }
    if (youtubeGroup) {
        youtubeGroup.style.display = hasYouTube ? 'block' : 'none';
    }
    
    if (mvGroup) {
        const isAlbumSong = document.getElementById('isAlbumSong').checked;
        if (!isAlbumSong) {
            mvGroup.style.display = 'block';
        }
        
        const mvOriginalIdInput = mvGroup.querySelector('[data-is-original="true"]');
        if (mvOriginalIdInput) {
            if (hasBilibili && !isAlbumSong) {
                mvOriginalIdInput.disabled = true;
                mvOriginalIdInput.style.backgroundColor = '';
                mvOriginalIdInput.style.cursor = 'not-allowed';
                mvOriginalIdInput.value = document.getElementById('bbId').value;
            } else {
                mvOriginalIdInput.disabled = false;
                mvOriginalIdInput.style.backgroundColor = '';
                mvOriginalIdInput.style.cursor = '';
            }
        }
    }
}

function syncBilibiliIdToMv() {
    const hasBilibili = document.getElementById('hasBilibili').checked;
    const bbId = document.getElementById('bbId').value;
    const mvOriginalIdInput = document.querySelector('[data-is-original="true"]');
    const isAlbumSong = document.getElementById('isAlbumSong').checked;
    
    if (hasBilibili && !isAlbumSong && mvOriginalIdInput) {
        mvOriginalIdInput.value = bbId;
    }
}

function toggleSongLanguageOther() {
    updateSegmentedSelectUI(SEGMENTED_SELECT_CONFIGS.songLanguage);
}

function toggleEnglishNameField() {
    const group = document.getElementById('songNameEnglishGroup');
    if (!group) return;
    const value = document.getElementById('songNameOriginal')?.value || '';
    const hasNonEnglishHalfWidth = /[^\x00-\x7F]/.test(value);
    group.style.display = hasNonEnglishHalfWidth ? 'block' : 'none';
}

function updateCustomIntroStatus() {
    const status = document.getElementById('customIntroStatus');
    if (!status) return;
    const enabled = getCheckboxValue('customIntroEnabled');
    const custom = getFormValue('customIntroText');
    status.textContent = (enabled && custom) ? '当前：使用自定义简介首段' : '当前：自动生成';
}

function openCustomIntroModal() {
    const modal = document.getElementById('customIntroModal');
    if (!modal) return;
    const auto = getMechanicalIntroFirstParagraph();
    const preview = document.getElementById('customIntroAutoPreview');
    if (preview) preview.textContent = auto;
    const input = document.getElementById('customIntroModalInput');
    const enabled = getCheckboxValue('customIntroEnabled');
    const custom = getFormValue('customIntroText');
    if (input) input.value = (enabled && custom) ? custom : auto;
    modal.style.display = 'flex';
}

function closeCustomIntroModal() {
    const modal = document.getElementById('customIntroModal');
    if (modal) modal.style.display = 'none';
}

function fillCustomIntroModalAuto() {
    const auto = getMechanicalIntroFirstParagraph();
    const preview = document.getElementById('customIntroAutoPreview');
    if (preview) preview.textContent = auto;
    const input = document.getElementById('customIntroModalInput');
    if (input) input.value = auto;
}

function clearCustomIntroModalOverride() {
    const checkbox = document.getElementById('customIntroEnabled');
    if (checkbox) checkbox.checked = false;
    const hidden = document.getElementById('customIntroText');
    if (hidden) hidden.value = '';
    updateCustomIntroStatus();
    closeCustomIntroModal();
    showToast('已恢复自动生成简介首段');
}

function saveCustomIntroModal() {
    const input = document.getElementById('customIntroModalInput');
    const value = input ? input.value.trim() : '';
    const auto = getMechanicalIntroFirstParagraph().trim();
    const checkbox = document.getElementById('customIntroEnabled');
    const hidden = document.getElementById('customIntroText');
    if (!value || value === auto) {
        if (checkbox) checkbox.checked = false;
        if (hidden) hidden.value = '';
    } else {
        if (checkbox) checkbox.checked = true;
        if (hidden) hidden.value = value;
    }
    updateCustomIntroStatus();
    closeCustomIntroModal();
}

let lyricsMultiVersionId = 0;
let lyricsMultiModeActive = false;
let lyricsMultiModeInitialized = false;
let draggingLyricsMultiItem = null;

function isLyricsMultiTemplateValue(value) {
    return value === 'LyricsKai/multi' || value === 'LyricsKai/colors/multi';
}

function isLyricsColorsMultiTemplateValue(value) {
    return value === 'LyricsKai/colors/multi';
}

function isRomaLyricsTemplateValue(value) {
    return value === 'LyricsKai/Roma' || value === 'LyricsKai/Roma/hover';
}

function isHoverLyricsTemplateValue(value) {
    return value === 'LyricsKai/hover' || value === 'LyricsKai/colors/hover' || value === 'LyricsKai/Roma/hover';
}

function isColorsLyricsTemplateValue(value) {
    return value === 'LyricsKai/colors'
        || value === 'LyricsKai/colors/hover'
        || value === 'LyricsKai/multi'
        || value === 'LyricsKai/colors/multi';
}

function isLyricsParamOutOfScope(key, templateValue) {
    const value = templateValue || getCurrentLyricsTemplateValue();
    const isMulti = isLyricsMultiTemplateValue(value);
    const isRoma = isRomaLyricsTemplateValue(value);
    const isHoverStyle = value === 'LyricsKai/hover' || value === 'LyricsKai/colors/hover';
    if (key === 'author') return true;
    if (key === 'templatestyles') return !isHoverStyle;
    if (key === 'colorsMode') return !isMulti;
    if (key === 'errMsg') return !isMulti;
    if (key === 'photrans' || key === 'fold' || key === 'name') return !isRoma || isMulti;
    return false;
}

function syncLyricsTemplateBranchButtons() {
    const select = document.getElementById('lyricsTemplate');
    const value = select ? select.value : 'LyricsKai';
    const colorsActive = value === 'LyricsKai/colors' || value === 'LyricsKai/colors/hover' || value === 'LyricsKai/colors/multi';
    const hoverActive = isHoverLyricsTemplateValue(value);
    const romaActive = isRomaLyricsTemplateValue(value);
    const multiActive = isLyricsMultiTemplateValue(value);
    const applyButton = function (id, active) {
        const button = document.getElementById(id);
        if (!button) return;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
    };
    applyButton('lyricsColorsBtn', colorsActive);
    applyButton('lyricsHoverBtn', hoverActive);
    applyButton('lyricsRomaBtn', romaActive);
    applyButton('lyricsMultiBtn', multiActive);
}

function toggleLyricsBranch(branch) {
    const select = document.getElementById('lyricsTemplate');
    if (!select) return;
    const value = select.value || 'LyricsKai';
    let colorsActive = value === 'LyricsKai/colors' || value === 'LyricsKai/colors/hover' || value === 'LyricsKai/colors/multi';
    let hoverActive = isHoverLyricsTemplateValue(value);
    let romaActive = isRomaLyricsTemplateValue(value);
    let multiActive = isLyricsMultiTemplateValue(value);
    if (branch === 'colors') {
        colorsActive = !colorsActive;
        if (colorsActive) romaActive = false;
    } else if (branch === 'hover') {
        hoverActive = !hoverActive;
        if (hoverActive) {
            multiActive = false;
        }
    } else if (branch === 'roma') {
        if (romaActive) {
            romaActive = false;
        } else {
            romaActive = true;
            colorsActive = false;
            multiActive = false;
        }
    } else if (branch === 'multi') {
        if (multiActive) {
            multiActive = false;
        } else {
            multiActive = true;
            hoverActive = false;
            romaActive = false;
        }
    }
    let nextValue = 'LyricsKai';
    if (romaActive) {
        nextValue = hoverActive ? 'LyricsKai/Roma/hover' : 'LyricsKai/Roma';
    } else if (multiActive) {
        nextValue = colorsActive ? 'LyricsKai/colors/multi' : 'LyricsKai/multi';
    } else if (colorsActive && hoverActive) {
        nextValue = 'LyricsKai/colors/hover';
    } else if (colorsActive) {
        nextValue = 'LyricsKai/colors';
    } else if (hoverActive) {
        nextValue = 'LyricsKai/hover';
    }
    if (nextValue === 'LyricsKai/colors/multi' && value !== 'LyricsKai/colors/multi') {
        getLyricsMultiCards().forEach(card => {
            const colorsCheckbox = card.querySelector('[data-field="colors"]');
            if (colorsCheckbox) colorsCheckbox.checked = true;
        });
    } else if (value === 'LyricsKai/colors/multi' && nextValue !== 'LyricsKai/colors/multi') {
        const colorModeCheckbox = document.getElementById('lyricsMultiColorMode');
        if (colorModeCheckbox) colorModeCheckbox.checked = false;
    }
    select.value = nextValue;
    toggleLyricsTemplateOptions();
}

function getLyricsMultiList() {
    return document.getElementById('lyricsMultiList');
}

function getLyricsMultiCards() {
    const list = getLyricsMultiList();
    return list ? [...list.querySelectorAll('.lyrics-multi-item')] : [];
}

const LYRICS_MULTI_RESERVED_VERSION_NAMES = new Set([
    'original', 'width', 'containerstyle', 'llang', 'rlang', 'lstyle', 'rstyle',
    'colors', 'charas', 'colorsMode', 'charaBlock', 'chorusName', 'groupName', 'traColors',
    'hasRuby', 'override', 'author', 'templatestyles', 'photrans', 'fold', 'name', 'errMsg'
]);

function getLyricsMultiVersionsData() {
    return getLyricsMultiCards().map(card => ({
        name: (card.querySelector('[data-field="name"]')?.value || '').trim(),
        lang: (card.querySelector('[data-field="lang"]')?.value || '').trim(),
        style: (card.querySelector('[data-field="style"]')?.value || '').trim(),
        colors: !!card.querySelector('[data-field="colors"]')?.checked,
        content: card._lyricsContent || ''
    }));
}

function getNextLyricsMultiVersionName() {
    const names = new Set(getLyricsMultiVersionsData().map(version => version.name));
    let index = 1;
    while (names.has(`译文${index}`)) index++;
    return `译文${index}`;
}

function sanitizeLyricsMultiVersionName(rawName) {
    return String(rawName === undefined || rawName === null ? '' : rawName)
        .trim()
        .replace(/[\[\]|=]/g, '')
        .replace(/\r?\n/g, ' ');
}

function getSafeLyricsMultiVersionNames(versions) {
    const used = new Set(LYRICS_MULTI_RESERVED_VERSION_NAMES);
    return (versions || []).map((version, index) => {
        let name = sanitizeLyricsMultiVersionName(version && version.name ? version.name : '');
        if (!name) {
            let suffixIndex = 1;
            do {
                name = `译文${index + suffixIndex}`;
                suffixIndex++;
            } while (used.has(name));
        } else if (used.has(name)) {
            const baseName = name;
            let suffix = 2;
            do {
                name = `${baseName}_${suffix}`;
                suffix++;
            } while (used.has(name));
        }
        used.add(name);
        return name;
    });
}

function isLyricsMultiColorModeEnabled(templateValue) {
    const value = templateValue || getCurrentLyricsTemplateValue();
    if (isLyricsColorsMultiTemplateValue(value)) return true;
    const checkbox = document.getElementById('lyricsMultiColorMode');
    return !!(checkbox && checkbox.checked);
}

function syncLyricsMultiColorModeUI(templateValue) {
    const checkbox = document.getElementById('lyricsMultiColorMode');
    if (!checkbox) return;
    const isColorsMulti = isLyricsColorsMultiTemplateValue(templateValue);
    if (isColorsMulti) {
        checkbox.checked = true;
        checkbox.disabled = true;
        checkbox.dataset.locked = '1';
        const label = document.getElementById('lyricsMultiColorModeLabel');
        if (label) label.title = 'Colors+Multi 组合会自动开启 colorsMode=on；如需逐卡关闭颜色解析，请取消对应卡片的“解析颜色标记”。';
    } else {
        checkbox.disabled = false;
        checkbox.dataset.locked = '0';
        const label = document.getElementById('lyricsMultiColorModeLabel');
        if (label) label.title = '';
    }
}

function onLyricsMultiColorModeChange() {
    const checkbox = document.getElementById('lyricsMultiColorMode');
    if (checkbox && checkbox.checked) {
        getLyricsMultiCards().forEach(card => {
            const cardColors = card.querySelector('[data-field="colors"]');
            if (cardColors) cardColors.checked = true;
        });
    }
    updateLyricsLineCount();
}

function handleLyricsMultiCardColorsChange(checkbox) {
    if (!checkbox || !checkbox.checked) {
        updateLyricsValidation();
        return;
    }
    const select = document.getElementById('lyricsTemplate');
    if (isLyricsColorsMultiTemplateValue(select ? select.value : '')) return;
    const globalCheckbox = document.getElementById('lyricsMultiColorMode');
    if (globalCheckbox && !globalCheckbox.checked) {
        globalCheckbox.checked = true;
    }
    updateLyricsValidation();
}

function updateLyricsMultiCardLineCount(card) {
    if (!card) return;
    const span = card.querySelector('.lyrics-multi-line-count');
    if (!span) return;
    const content = card._lyricsContent || '';
    const count = countLyricsLines(content);
    span.textContent = `(${count}行)`;
}

function syncLyricsMultiPrimaryToMain() {
    const cards = getLyricsMultiCards();
    const content = cards.length > 0 ? (cards[0]._lyricsContent || '') : '';
    const main = document.getElementById('lyricsTranslated');
    if (!main) return;
    if (main.value !== content) {
        syncingTranslatedEditorToMain = true;
        try {
            main.value = content;
            main.dispatchEvent(new Event('input', { bubbles: true }));
        } finally {
            syncingTranslatedEditorToMain = false;
        }
    }
}

function updateLyricsMultiModeUI(isMulti) {
    const translatedGroup = document.getElementById('lyricsTranslatedGroup');
    const multiGroup = document.getElementById('lyricsMultiGroup');
    if (translatedGroup) translatedGroup.style.display = isMulti ? 'none' : 'block';
    if (multiGroup) multiGroup.style.display = isMulti ? 'block' : 'none';
}

function handleLyricsMultiDragStart(e) {
    draggingLyricsMultiItem = this;
    this.classList.add('dragging');
    if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', this.dataset.itemId || '');
    }
}

function handleLyricsMultiDragEnd() {
    draggingLyricsMultiItem = null;
    this.classList.remove('dragging');
}

function handleLyricsMultiDragOver(e) {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
}

function onLyricsMultiOrderChanged() {
    const select = document.getElementById('lyricsTemplate');
    if (isLyricsMultiTemplateValue(select ? select.value : '')) {
        syncLyricsMultiPrimaryToMain();
    }
    updateLyricsLineCount();
}

function handleLyricsMultiDrop(e) {
    e.preventDefault();
    const draggingItem = draggingLyricsMultiItem;
    const list = e.currentTarget.parentNode;
    if (!draggingItem || e.currentTarget === draggingItem || draggingItem.parentNode !== list) return;
    const items = [...list.querySelectorAll('.lyrics-multi-item')];
    const draggingIndex = items.indexOf(draggingItem);
    const targetIndex = items.indexOf(e.currentTarget);
    if (draggingIndex < targetIndex) {
        list.insertBefore(draggingItem, e.currentTarget.nextSibling);
    } else {
        list.insertBefore(draggingItem, e.currentTarget);
    }
    onLyricsMultiOrderChanged();
}

function addLyricsMultiVersion(data = {}) {
    const list = getLyricsMultiList();
    if (!list) return null;
    const itemId = lyricsMultiVersionId++;
    const hasName = data && data.name !== undefined && data.name !== null;
    const versionName = hasName ? String(data.name) : getNextLyricsMultiVersionName();
    const versionLang = data && data.lang !== undefined && data.lang !== null ? String(data.lang) : '';
    const versionStyle = data && data.style !== undefined && data.style !== null ? String(data.style) : '';
    const versionColors = data && data.colors !== undefined && data.colors !== null
        ? !!data.colors
        : isLyricsMultiColorModeEnabled();
    const versionContent = data && data.content !== undefined && data.content !== null ? String(data.content) : '';
    const item = document.createElement('div');
    item.className = 'lyrics-multi-item';
    item.draggable = true;
    item.dataset.itemId = String(itemId);
    item.innerHTML = `
        <div class="lyrics-multi-main-row">
            <span class="drag-handle">☰</span>
            <input type="text" class="lyrics-multi-name" data-field="name" placeholder="译文名称" aria-label="译文名称">
            <input type="text" class="lyrics-multi-lang" data-field="lang" placeholder="语言" aria-label="语言标签" title="可选语言标签；留空时译文默认 zh">
            <span class="lyrics-multi-line-count line-count"></span>
            <div class="lyrics-multi-actions">
                <button type="button" class="btn btn-small btn-outline lyrics-multi-edit-btn" onclick="openLyricsMultiVersionEditor(${itemId})">编辑</button>
                <button type="button" class="btn-remove lyrics-multi-remove-btn" title="删除" aria-label="删除" onclick="removeLyricsMultiVersion(${itemId})">×</button>
            </div>
        </div>
        <div class="lyrics-multi-extra-row">
            <input type="text" class="lyrics-multi-style" data-field="style" placeholder="样式（可选，如 color:#e00）" aria-label="译文样式">
            <label class="checkbox-label lyrics-multi-colors-label" title="开启 colorsMode 后，解析该译文中的 @n 等颜色标记">
                <input type="checkbox" data-field="colors">
                <span>解析颜色标记</span>
            </label>
        </div>
    `;
    item._lyricsContent = versionContent;
    item.querySelector('[data-field="name"]').value = versionName;
    item.querySelector('[data-field="lang"]').value = versionLang;
    item.querySelector('[data-field="style"]').value = versionStyle;
    const colorsCheckbox = item.querySelector('[data-field="colors"]');
    colorsCheckbox.checked = versionColors;
    item.querySelector('[data-field="name"]').addEventListener('input', updateLyricsLineCount);
    colorsCheckbox.addEventListener('change', function () {
        handleLyricsMultiCardColorsChange(this);
    });
    item.addEventListener('dragstart', handleLyricsMultiDragStart);
    item.addEventListener('dragend', handleLyricsMultiDragEnd);
    item.addEventListener('dragover', handleLyricsMultiDragOver);
    item.addEventListener('drop', handleLyricsMultiDrop);
    list.appendChild(item);
    updateLyricsMultiCardLineCount(item);
    updateLyricsLineCount();
    return item;
}

function removeLyricsMultiVersion(itemId) {
    const list = getLyricsMultiList();
    if (!list) return;
    const item = list.querySelector(`.lyrics-multi-item[data-item-id="${itemId}"]`);
    if (!item) return;
    item.remove();
    const select = document.getElementById('lyricsTemplate');
    if (isLyricsMultiTemplateValue(select ? select.value : '')) {
        syncLyricsMultiPrimaryToMain();
    }
    updateLyricsLineCount();
}

function openLyricsMultiVersionEditor(itemId) {
    const list = getLyricsMultiList();
    if (!list) return;
    const item = list.querySelector(`.lyrics-multi-item[data-item-id="${itemId}"]`);
    if (item) openLyricsTranslatedEditor(item);
}

function restoreLyricsMultiVersions(versions) {
    const list = getLyricsMultiList();
    if (!list) return;
    list.innerHTML = '';
    (versions || []).forEach(version => {
        if (typeof version === 'string') {
            addLyricsMultiVersion({ content: version });
        } else if (version && typeof version === 'object') {
            addLyricsMultiVersion({
                name: version.name !== undefined ? version.name : undefined,
                lang: version.lang || '',
                style: version.style || '',
                colors: version.colors !== undefined ? version.colors : undefined,
                content: version.content || ''
            });
        }
    });
    updateLyricsLineCount();
}

function clearLyricsMultiVersions() {
    const list = getLyricsMultiList();
    if (list) list.innerHTML = '';
    updateLyricsLineCount();
}

function toggleLyricsTemplateOptions() {
    const select = document.getElementById('lyricsTemplate');
    const value = select ? select.value : 'LyricsKai';
    const isRoma = isRomaLyricsTemplateValue(value);
    const group = document.getElementById('lyricsRomaGroup');
    if (group) {
        group.style.display = isRoma ? 'block' : 'none';
    }
    const isMulti = isLyricsMultiTemplateValue(value);
    const list = getLyricsMultiList();
    const main = document.getElementById('lyricsTranslated');
    if (isMulti) {
        if (!lyricsMultiModeActive || !lyricsMultiModeInitialized) {
            const cards = list ? [...list.querySelectorAll('.lyrics-multi-item')] : [];
            if (!lyricsMultiModeInitialized) {
                if (cards.length === 0) {
                    addLyricsMultiVersion({ name: '译文1', content: main ? main.value : '' });
                }
            } else if (cards.length === 0) {
                addLyricsMultiVersion({ name: '译文1', content: main ? main.value : '' });
            } else if (main) {
                cards[0]._lyricsContent = main.value;
                updateLyricsMultiCardLineCount(cards[0]);
                updateLyricsLineCount();
            }
        }
    } else if (lyricsMultiModeActive && lyricsMultiModeInitialized) {
        syncLyricsMultiPrimaryToMain();
    }
    lyricsMultiModeActive = isMulti;
    lyricsMultiModeInitialized = true;
    syncLyricsMultiColorModeUI(value);
    updateLyricsMultiModeUI(isMulti);
    updateLyricsFuriganaAvailability(value);
    syncLyricsTemplateBranchButtons();
    updateLyricsBranchSyntaxHint(value);
    renderAdvancedParamsList('lyrics');
    updateLyricsLineCount();
}

function getAutoSongNameDisplay() {
    const songNameOriginal = getFormValue('songNameOriginal');
    const songNameOriginalLj = getCheckboxValue('songNameOriginalLj');
    const songNameEnglish = getFormValue('songNameEnglish');
    const songNameTranslated = getFormValue('songNameTranslated');
    let display = applyLjTemplate(songNameOriginal, songNameOriginalLj);
    if (songNameEnglish) display += `<br>${songNameEnglish}`;
    if (songNameTranslated) display += `<br>${songNameTranslated}`;
    return display;
}

function updateSongNameCustomStatus() {
    const status = document.getElementById('customSongNameStatus');
    if (!status) return;
    const custom = getFormValue('customSongNameMarkup');
    status.textContent = custom ? '当前：使用自定义歌曲名称格式' : '当前：自动生成';
}

function openSongNameModal() {
    const modal = document.getElementById('songNameModal');
    if (!modal) return;
    const auto = getAutoSongNameDisplay();
    const custom = getFormValue('customSongNameMarkup');
    const preview = document.getElementById('songNameAutoPreview');
    if (preview) preview.textContent = auto;
    const input = document.getElementById('songNameModalInput');
    if (input) input.value = custom || auto;
    modal.style.display = 'flex';
}

function closeSongNameModal() {
    const modal = document.getElementById('songNameModal');
    if (modal) modal.style.display = 'none';
}

function fillSongNameModalAuto() {
    const auto = getAutoSongNameDisplay();
    const preview = document.getElementById('songNameAutoPreview');
    if (preview) preview.textContent = auto;
    const input = document.getElementById('songNameModalInput');
    if (input) input.value = auto;
}

function clearSongNameModalOverride() {
    const hidden = document.getElementById('customSongNameMarkup');
    if (hidden) hidden.value = '';
    updateSongNameCustomStatus();
    closeSongNameModal();
    showToast('已恢复自动生成歌曲名称');
}

function saveSongNameModal() {
    const input = document.getElementById('songNameModalInput');
    const hidden = document.getElementById('customSongNameMarkup');
    const value = input ? input.value.trim() : '';
    const auto = getAutoSongNameDisplay().trim();
    if (hidden) hidden.value = (!value || value === auto) ? '' : value;
    updateSongNameCustomStatus();
    closeSongNameModal();
}

function getUniqueEngineParts(vocalistData) {
    const allEngines = (vocalistData || []).map(v => v.engine).filter(e => e);
    return [...new Set(allEngines.join('、').split(/[、,，]/).map(e => e.trim()).filter(e => e))];
}

function buildProducerLinksFromForm() {
    const producerName = getFormValue('producerName');
    const producerEntryNameDifferent = getCheckboxValue('producerEntryNameDifferent');
    const producerEntryName = producerEntryNameDifferent ? getFormValue('producerEntryName') : '';
    const producerNameLj = getCheckboxValue('producerNameLj');
    const producerDead = getCheckboxValue('producerDead');
    const producerItems = [];
    if (producerName) {
        producerItems.push({ name: producerName, entryName: producerEntryName, lj: producerNameLj, dead: producerDead });
    }
    getProducerData().forEach(producer => producerItems.push(producer));
    return producerItems.map(producer => formatProducerLink(producer.name, producer.entryName, producer.lj, producer.dead)).filter(Boolean);
}

function buildLeadFirstParagraphFromContext(ctx) {
    const songNameOriginal = ctx.songNameOriginal || '';
    const songNameTranslated = ctx.songNameTranslated || '';
    const producerDisplayLink = ctx.producerDisplayLink || '';
    const vocalistNamesIntroDisplay = ctx.vocalistNamesIntroDisplay || '';
    const engineParts = ctx.engineParts || [];
    const introEngineParts = engineParts.filter(e => !isNewTypeEngine(e));
    const engineDisplay = introEngineParts.map(e => `[[${e}]]`).join('和');

    let paragraph = `《'''${applyLjTemplate(songNameOriginal, ctx.songNameOriginalLj)}'''》`;
    if (songNameTranslated) {
        paragraph += `（${songNameTranslated}）`;
    }

    if (ctx.isAlbumSong) {
        const albumDisplay = applyLjTemplate(ctx.albumName || '', ctx.albumNameLj);
        paragraph += `是${producerDisplayLink}于${ctx.albumReleaseDate || ''}发售的${engineDisplay}专辑《'''${albumDisplay}'''》的收录曲目，由${vocalistNamesIntroDisplay}演唱。`;
        if (ctx.otherAlbums && ctx.otherAlbums.length > 0) {
            paragraph += `也被收录于专辑${formatAlbumList(ctx.otherAlbums)}中。`;
        }
        return paragraph;
    }

    paragraph += `是${producerDisplayLink}`;
    const postDates = ctx.postDates || [];
    if (postDates.length > 0) {
        const dateGroups = [];
        postDates.forEach(item => {
            let group = dateGroups.find(entry => entry.date === item.date);
            if (!group) {
                group = { date: item.date, sites: [] };
                dateGroups.push(group);
            }
            group.sites.push(item.site);
        });
        dateGroups.forEach((group, index) => {
            const siteLinks = group.sites.map(site => `[[${site}]]`);
            let linkedSites;
            if (siteLinks.length <= 1) {
                linkedSites = siteLinks.join('');
            } else if (siteLinks.length === 2) {
                linkedSites = `${siteLinks[0]}与${siteLinks[1]}`;
            } else {
                linkedSites = `${siteLinks.slice(0, -1).join('、')}与${siteLinks[siteLinks.length - 1]}`;
            }
            if (index === 0) {
                paragraph += `${group.date ? `于${group.date}` : ''}投稿至${linkedSites}`;
            } else {
                paragraph += `、${group.date ? `${group.date}` : ''}投稿至${linkedSites}`;
            }
        });
        paragraph += '的';
    } else {
        paragraph += `投稿的`;
    }

    paragraph += `${engineDisplay}${ctx.songLanguage || ''}${ctx.songType || ''}歌曲，由${vocalistNamesIntroDisplay}演唱`;

    if (ctx.albumName) {
        let allAlbums = [{ name: ctx.albumName, lj: ctx.albumNameLj }];
        if (ctx.otherAlbums && ctx.otherAlbums.length > 0) {
            allAlbums = allAlbums.concat(ctx.otherAlbums);
        }
        paragraph += `，并被收录于${formatAlbumList(allAlbums)}中`;
    }
    paragraph += `。`;
    return paragraph;
}

function getLeadFirstParagraphContextFromForm() {
    const songNameOriginal = getFormValue('songNameOriginal');
    const songNameOriginalLj = getCheckboxValue('songNameOriginalLj');
    const songNameTranslated = getFormValue('songNameTranslated');
    const producerDisplayLink = buildProducerLinksFromForm().join('、');
    const vocalistData = getVocalistData();
    const engineParts = getUniqueEngineParts(vocalistData);
    const vocalistNamesIntroDisplay = formatVocalistNamesDisplay(vocalistData);
    const isAlbumSong = getCheckboxValue('isAlbumSong');
    const albumName = getFormValue('albumName');
    const albumNameLj = getCheckboxValue('albumNameLj');
    const albumReleaseDate = formatDateChinese(getFormValue('albumReleaseDate'));
    const otherAlbums = getOtherAlbumsData().filter(album => album.name);

    let songLanguage = getFormValue('songLanguage');
    const songLanguageOther = getFormValue('songLanguageOther');
    if (songLanguage === '其它' && songLanguageOther) songLanguage = songLanguageOther;
    let songType = getFormValue('songType');
    const songTypeOther = getFormValue('songTypeOther');
    if (songType === '其它' && songTypeOther) songType = songTypeOther;

    const useNiconico = !isAlbumSong && getCheckboxValue('hasNiconico');
    const useBilibili = !isAlbumSong && getCheckboxValue('hasBilibili');
    const useYouTube = !isAlbumSong && getCheckboxValue('hasYouTube');
    const postDates = [];
    if (useNiconico && getFormValue('nndId')) {
        postDates.push({ date: formatDateChinese(getFormValue('nndDate')), site: 'niconico' });
    }
    if (useYouTube && getFormValue('ytId')) {
        postDates.push({ date: formatDateChinese(getFormValue('ytDate')), site: 'YouTube' });
    }
    if (useBilibili && getFormValue('bbId')) {
        postDates.push({ date: formatDateChinese(getFormValue('bbDate')), site: 'bilibili' });
    }

    return {
        songNameOriginal,
        songNameOriginalLj,
        songNameTranslated,
        producerDisplayLink,
        vocalistNamesIntroDisplay,
        engineParts,
        isAlbumSong,
        albumName,
        albumNameLj,
        albumReleaseDate,
        otherAlbums,
        postDates,
        songLanguage,
        songType
    };
}

function getMechanicalIntroFirstParagraph() {
    return buildLeadFirstParagraphFromContext(getLeadFirstParagraphContextFromForm());
}

function normalizeHexColor(hex) {
    let value = String(hex || '').trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(value)) {
        value = value.split('').map(ch => ch + ch).join('');
    }
    if (/^[0-9a-fA-F]{6}$/.test(value)) {
        return `#${value.toLowerCase()}`;
    }
    return null;
}

function hexToRgba(hex, alpha = 0.8) {
    const value = (hex || '').trim();
    const match = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(value);
    if (!match) return value;
    let color = match[1];
    if (color.length === 3) {
        color = color.split('').map(ch => ch + ch).join('');
    }
    const r = parseInt(color.slice(0, 2), 16);
    const g = parseInt(color.slice(2, 4), 16);
    const b = parseInt(color.slice(4, 6), 16);
    const safeAlpha = Number.isFinite(alpha) ? Number(alpha.toFixed(2)) : 0.8;
    return `rgba(${r},${g},${b},${safeAlpha})`;
}

function getColorAlphaValue(suffix) {
    const slider = document.getElementById(`customColor${suffix}Alpha`);
    const percent = slider ? Number(slider.value) : 80;
    if (!Number.isFinite(percent)) return 0.8;
    return Math.round(Math.min(100, Math.max(0, percent))) / 100;
}

function getBasicCustomColorValue() {
    const bg = document.getElementById('customColorBg')?.value || '#ffffff';
    const text = document.getElementById('customColorText')?.value || '#000000';
    return `${hexToRgba(bg, getColorAlphaValue('Bg'))};color:${hexToRgba(text, getColorAlphaValue('Text'))}`;
}

function getCustomColorValue() {
    if (!getCheckboxValue('customColorEnabled')) return '';
    if (getCheckboxValue('customColorAdvanced')) {
        return getFormValue('customColor');
    }
    return getBasicCustomColorValue();
}

function updateCustomColorPreview() {
    const preview = document.getElementById('customColorPreview');
    if (!preview) return;
    preview.textContent = getCheckboxValue('customColorEnabled') && !getCheckboxValue('customColorAdvanced')
        ? `生成颜色参数：${getBasicCustomColorValue()}`
        : '';
}

function handleCustomColorPickerInput(suffix) {
    const colorInput = document.getElementById(`customColor${suffix}`);
    const hexInput = document.getElementById(`customColor${suffix}Hex`);
    if (colorInput && hexInput) {
        hexInput.value = colorInput.value.replace(/^#/, '').toUpperCase();
        hexInput.classList.remove('invalid');
    }
    updateCustomColorPreview();
}

function handleCustomColorHexInput(suffix) {
    const hexInput = document.getElementById(`customColor${suffix}Hex`);
    const colorInput = document.getElementById(`customColor${suffix}`);
    if (!hexInput || !colorInput) return;
    const normalized = normalizeHexColor(hexInput.value);
    if (normalized) {
        hexInput.classList.remove('invalid');
        colorInput.value = normalized;
        updateCustomColorPreview();
    } else {
        hexInput.classList.add('invalid');
    }
}

function handleCustomColorHexBlur(suffix) {
    const hexInput = document.getElementById(`customColor${suffix}Hex`);
    const colorInput = document.getElementById(`customColor${suffix}`);
    if (!hexInput || !colorInput) return;
    const normalized = normalizeHexColor(hexInput.value);
    if (normalized) {
        colorInput.value = normalized;
        hexInput.value = normalized.slice(1).toUpperCase();
    } else {
        hexInput.value = colorInput.value.replace(/^#/, '').toUpperCase();
    }
    hexInput.classList.remove('invalid');
    updateCustomColorPreview();
}

function handleCustomColorAlphaInput(suffix) {
    const slider = document.getElementById(`customColor${suffix}Alpha`);
    const valueInput = document.getElementById(`customColor${suffix}AlphaValue`);
    if (slider && valueInput) {
        valueInput.value = `${slider.value}%`;
        valueInput.classList.remove('invalid');
    }
    updateCustomColorPreview();
}

function handleCustomColorAlphaTextInput(suffix) {
    const slider = document.getElementById(`customColor${suffix}Alpha`);
    const valueInput = document.getElementById(`customColor${suffix}AlphaValue`);
    if (!slider || !valueInput) return;
    const match = /^(\d{1,3})%?$/.exec(valueInput.value.trim());
    if (match) {
        const percent = parseInt(match[1], 10);
        if (percent >= 0 && percent <= 100) {
            valueInput.classList.remove('invalid');
            slider.value = String(percent);
            updateCustomColorPreview();
            return;
        }
    }
    valueInput.classList.add('invalid');
}

function handleCustomColorAlphaTextBlur(suffix) {
    const slider = document.getElementById(`customColor${suffix}Alpha`);
    const valueInput = document.getElementById(`customColor${suffix}AlphaValue`);
    if (!slider || !valueInput) return;
    valueInput.value = `${slider.value}%`;
    valueInput.classList.remove('invalid');
    updateCustomColorPreview();
}

function toggleCustomColor() {
    const enabled = getCheckboxValue('customColorEnabled');
    const advanced = getCheckboxValue('customColorAdvanced');
    const options = document.getElementById('customColorOptions');
    const basicGroup = document.getElementById('customColorBasicGroup');
    const advancedGroup = document.getElementById('customColorAdvancedGroup');
    if (options) options.style.display = enabled ? 'block' : 'none';
    if (basicGroup) basicGroup.style.display = advanced ? 'none' : 'block';
    if (advancedGroup) advancedGroup.style.display = advanced ? 'block' : 'none';
    updateCustomColorPreview();
}

function toggleSongTypeOther() {
    updateSegmentedSelectUI(SEGMENTED_SELECT_CONFIGS.songType);
}

function toggleTranslatorUser() {
    const isUser = document.getElementById('translatorIsUser').checked;
    const sourceGroup = document.getElementById('translationSourceGroup');
    const sourceNameGroup = document.getElementById('translationSourceNameGroup');
    
    if (sourceGroup) {
        sourceGroup.style.display = isUser ? 'none' : 'block';
    }
    if (sourceNameGroup) {
        sourceNameGroup.style.display = isUser ? 'none' : 'block';
    }
}

function togglePostTextCredit() {
    const select = document.getElementById('postTextCreditType');
    const customGroup = document.getElementById('postTextCreditCustomGroup');
    if (!select || !customGroup) return;
    customGroup.style.display = select.value === 'custom' ? 'block' : 'none';
}

let mvItemId = 0;

function initMvList() {
    const mvList = document.getElementById('mvList');
    if (mvList) {
        mvList.innerHTML = '';
        addMvOriginalItem();
    }
}

function addMvOriginalItem() {
    const mvList = document.getElementById('mvList');
    const itemId = mvItemId++;
    
    const mvItem = document.createElement('div');
    mvItem.className = 'mv-item mv-item-original';
    mvItem.dataset.itemId = itemId;
    
    mvItem.innerHTML = `
        <span class="mv-label">原曲</span>
        <input type="text" class="mv-id" placeholder="BV号" data-field="mvId" data-is-original="true">
    `;
    
    mvList.appendChild(mvItem);
}

const VOCALIST_PRESETS = [
    { name: '初音未来', count: 5541, template: '初音未来', foldType: 'positional', engines: ['VOCALOID', 'New Type'] },
    { name: '镜音铃', count: 1045, template: null, foldType: 'state', engines: ['VOCALOID', 'New Type'] },
    { name: 'Megpoid', label: 'Megpoid（GUMI）', count: 992, template: null, foldType: 'state', engines: ['VOCALOID', 'Synthesizer V', 'A.I.VOICE'] },
    { name: '镜音连', count: 617, template: null, foldType: 'state', engines: ['VOCALOID', 'New Type'] },
    { name: '重音Teto', count: 603, template: '重音Teto', foldType: 'state', engines: ['UTAU', 'Synthesizer V', 'TALQu', 'VOICEPEAK'] },
    { name: 'flower', count: 569, template: 'Flower', foldType: 'state', engines: ['VOCALOID', 'CeVIO', 'VoiSona', 'A.I.VOICE'] },
    { name: 'IA', count: 521, template: 'IA', foldType: 'state', engines: ['VOCALOID', 'CeVIO', 'VoiSona'] },
    { name: '巡音流歌', count: 506, template: '巡音流歌', foldType: 'state', engines: ['VOCALOID'] },
    { name: '可不', count: 395, template: '可不', foldType: 'positional', engines: ['CeVIO'] },
    { name: 'KAITO', count: 302, template: 'KAITO', foldType: 'state', engines: ['VOCALOID'] },
    { name: '音街鳗', count: 233, template: null, foldType: 'state', engines: ['VOCALOID', 'Synthesizer V', 'VOICEPEAK', 'VOICEROID', 'A.I.VOICE'] },
    { name: '歌爱雪', count: 220, template: '歌爱雪', foldType: 'state', engines: ['VOCALOID'] },
    { name: 'MEIKO', count: 207, template: 'MEIKO', foldType: 'state', engines: ['VOCALOID'] },
    { name: '呗音Uta', count: 195, template: null, foldType: 'state', engines: ['UTAU'] },
    { name: '结月缘', count: 153, template: '结月缘', foldType: 'state', engines: ['VOCALOID', 'CeVIO', 'VoiSona', 'VOICEROID', 'A.I.VOICE'] },
    { name: 'Gackpoid', count: 89, template: null, foldType: 'state', engines: ['VOCALOID'] },
    { name: '苍姬拉碧斯', count: 67, template: null, foldType: 'state', engines: ['VOCALOID', 'CoeAvatar'] },
    { name: '洛天依', count: 66, template: '洛天依', foldType: 'positional', engines: ['VOCALOID', 'ACE Studio', 'X Studio'] },
    { name: 'VY1', count: 66, template: 'VY1', foldType: 'positional', engines: ['VOCALOID', 'A.I.VOICE'] },
    { name: 'NurseRobot TypeT', count: 63, template: 'NurseRobot TypeT', foldType: 'positional', engines: ['VOCALOID', 'UTAU', 'VoiSona', 'VOICEVOX', 'COEIROINK', 'CoeFont'] }
];

const ENGINE_PRESETS = [
    { name: 'VOCALOID', count: 9618 },
    { name: 'UTAU', count: 779 },
    { name: 'CeVIO', count: 724 },
    { name: 'Synthesizer V', count: 651 },
    { name: 'VoiSona', count: 101 },
    { name: 'NEUTRINO', count: 79 },
    { name: 'VOICEVOX', count: 62 },
    { name: 'VOICEROID', count: 54 },
    { name: 'New Type', count: 31 },
    { name: 'A.I.VOICE', count: 25 }
];

let vocalistItemId = 0;
const vocalistState = [];
let vocalistModalEditingId = null;

function getVocalistPreset(name) {
    return VOCALIST_PRESETS.find(preset => preset.name === name) || null;
}

function getEnginePreset(name) {
    return ENGINE_PRESETS.find(preset => preset.name === name) || null;
}

function initVocalistList() {
    vocalistState.length = 0;
    renderVocalistList();
}

function loadVocalistList(items) {
    vocalistState.length = 0;
    (items || []).forEach(item => {
        if (!item || !item.name) return;
        const name = String(item.name).trim();
        const engine = String(item.engine || '').trim();
        const preset = getVocalistPreset(name);
        let template;
        let templateFoldType;
        let templateState;
        let lj;
        let useTemplate;
        if (preset) {
            const rawTemplateName = String(item.template || '').trim();
            useTemplate = item.useTemplate !== undefined ? !!item.useTemplate : !!rawTemplateName;
            if (preset.template) {
                template = useTemplate ? preset.template : '';
                templateFoldType = preset.foldType || 'state';
                const defaultState = templateFoldType === 'positional' ? 'expanded' : 'collapsed';
                templateState = useTemplate
                    ? ((item.templateState === 'expanded' || item.templateState === 'collapsed') ? item.templateState : defaultState)
                    : 'default';
            } else {
                template = useTemplate ? (rawTemplateName || preset.name) : '';
                templateFoldType = item.templateFoldType === 'positional' ? 'positional' : 'state';
                templateState = useTemplate && ['default', 'collapsed', 'expanded'].includes(item.templateState)
                    ? item.templateState
                    : 'default';
            }
            lj = false;
        } else {
            const rawTemplateName = String(item.template || '').trim();
            useTemplate = item.useTemplate !== undefined ? !!item.useTemplate : !!rawTemplateName;
            template = useTemplate ? (rawTemplateName || name) : '';
            templateFoldType = item.templateFoldType === 'positional' ? 'positional' : 'state';
            templateState = useTemplate && ['default', 'collapsed', 'expanded'].includes(item.templateState)
                ? item.templateState
                : 'default';
            lj = !!item.lj;
        }
        const presetId = preset ? preset.name : null;
        vocalistState.push({
            id: vocalistItemId++,
            name,
            engine,
            template,
            lj,
            templateFoldType,
            templateState,
            presetId,
            useTemplate
        });
    });
    renderVocalistList();
}

function renderVocalistList() {
    const list = document.getElementById('vocalistList');
    if (!list) return;
    list.innerHTML = '';
    vocalistState.forEach(item => {
        const row = document.createElement('div');
        row.className = 'advanced-param-item vocalist-entry';
        row.dataset.itemId = item.id;
        const keySpan = document.createElement('span');
        keySpan.className = 'advanced-param-key';
        keySpan.textContent = formatVocalistListDisplayName(item);
        const metaParts = [];
        if (item.engine) metaParts.push(`引擎：${item.engine}`);
        if (item.template) {
            const foldLabel = item.templateFoldType === 'positional' ? '默认展开型' : '默认折叠型';
            const stateLabels = { default: '默认', collapsed: '折叠', expanded: '展开' };
            metaParts.push(`模板：${item.template}（${foldLabel} / ${stateLabels[item.templateState] || '默认'}）`);
        } else {
            metaParts.push('模板：无');
        }
        if (item.lj) metaParts.push('{{lj}}');
        const valueSpan = document.createElement('span');
        valueSpan.className = 'advanced-param-value';
        valueSpan.textContent = metaParts.join(' · ');
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'btn-advanced-edit';
        editBtn.textContent = '编辑';
        editBtn.addEventListener('click', function () { openVocalistModal(item.id); });
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'btn-remove';
        removeBtn.textContent = '×';
        removeBtn.addEventListener('click', function () { removeVocalistEntry(item.id); });
        row.appendChild(keySpan);
        row.appendChild(valueSpan);
        row.appendChild(editBtn);
        row.appendChild(removeBtn);
        list.appendChild(row);
    });
}

function removeVocalistEntry(itemId) {
    const index = vocalistState.findIndex(i => String(i.id) === String(itemId));
    if (index >= 0) {
        vocalistState.splice(index, 1);
        renderVocalistList();
    }
}

function getVocalistData() {
    return vocalistState.map(item => ({
        name: item.name,
        engine: item.engine,
        template: item.template,
        lj: getVocalistPreset(item.name) ? false : item.lj,
        templateFoldType: item.templateFoldType,
        templateState: item.templateState,
        presetId: item.presetId,
        useTemplate: item.useTemplate
    }));
}

function populateVocalistModalSelects() {
    const nameSelect = document.getElementById('vocalistNameSelect');
    nameSelect.innerHTML = '';
    VOCALIST_PRESETS.forEach(preset => {
        const option = document.createElement('option');
        option.value = preset.name;
        option.textContent = preset.label || preset.name;
        nameSelect.appendChild(option);
    });
    const customNameOption = document.createElement('option');
    customNameOption.value = '__custom__';
    customNameOption.textContent = '其他（手动填写）';
    nameSelect.appendChild(customNameOption);
}

function populateEngineSelectForVocalist(nameValue, selectedEngine) {
    const engineSelect = document.getElementById('vocalistEngineSelect');
    const customEngine = document.getElementById('vocalistEngineCustom');
    if (!engineSelect) return;
    engineSelect.innerHTML = '';
    let engineNames = [];
    if (nameValue === '__custom__') {
        engineNames = ENGINE_PRESETS.map(preset => preset.name);
    } else {
        const preset = getVocalistPreset(nameValue);
        engineNames = preset && Array.isArray(preset.engines) ? preset.engines.slice() : [];
    }
    engineNames.forEach(name => {
        const option = document.createElement('option');
        option.value = name;
        option.textContent = name;
        engineSelect.appendChild(option);
    });
    const customEngineOption = document.createElement('option');
    customEngineOption.value = '__custom__';
    customEngineOption.textContent = '其他（手动填写）';
    engineSelect.appendChild(customEngineOption);
    if (selectedEngine && engineNames.includes(selectedEngine)) {
        engineSelect.value = selectedEngine;
        if (customEngine) customEngine.value = '';
    } else if (selectedEngine) {
        engineSelect.value = '__custom__';
        if (customEngine) customEngine.value = selectedEngine;
    } else if (engineNames.length > 0) {
        engineSelect.value = engineNames[0];
        if (customEngine) customEngine.value = '';
    } else {
        engineSelect.value = '__custom__';
        if (customEngine) customEngine.value = '';
    }
}

function updateVocalistCollapseOptions(preset, preferredState) {
    const select = document.getElementById('vocalistTemplateCollapseSelect');
    if (!select) return;
    const defaultState = preset && preset.foldType === 'positional' ? 'expanded' : 'collapsed';
    const otherState = defaultState === 'expanded' ? 'collapsed' : 'expanded';
    select.innerHTML = '';
    const defaultOption = document.createElement('option');
    defaultOption.value = defaultState;
    defaultOption.textContent = defaultState === 'expanded' ? '展开（默认）' : '折叠（默认）';
    select.appendChild(defaultOption);
    const otherOption = document.createElement('option');
    otherOption.value = otherState;
    otherOption.textContent = otherState === 'expanded' ? '展开' : '折叠';
    select.appendChild(otherOption);
    if (preferredState === 'expanded' || preferredState === 'collapsed') {
        select.value = preferredState;
    } else {
        select.value = defaultState;
    }
}

function updateVocalistModalVisibility() {
    const nameSelect = document.getElementById('vocalistNameSelect');
    const engineSelect = document.getElementById('vocalistEngineSelect');
    const nameCustomGroup = document.getElementById('vocalistNameCustomGroup');
    const engineCustomGroup = document.getElementById('vocalistEngineCustomGroup');
    const isCustomName = nameSelect.value === '__custom__';
    if (nameCustomGroup) nameCustomGroup.style.display = isCustomName ? 'block' : 'none';
    if (engineCustomGroup) engineCustomGroup.style.display = engineSelect.value === '__custom__' ? 'block' : 'none';
    const ljLabel = document.getElementById('vocalistLjLabel');
    const ljInput = document.getElementById('vocalistLjInput');
    if (ljLabel) ljLabel.style.display = isCustomName ? 'inline-flex' : 'none';
    if (!isCustomName && ljInput) ljInput.checked = false;
    const presetTemplateGroup = document.getElementById('vocalistPresetTemplateGroup');
    if (presetTemplateGroup) presetTemplateGroup.style.display = 'block';
    const preset = isCustomName ? null : getVocalistPreset(nameSelect.value);
    const isMissingPreset = !isCustomName && preset && !preset.template;
    const useTemplateCheckbox = document.getElementById('vocalistUseTemplateCheckbox');
    if (useTemplateCheckbox) useTemplateCheckbox.disabled = false;
    const useTemplateChecked = !!(useTemplateCheckbox && useTemplateCheckbox.checked);
    const label = document.getElementById('vocalistUseTemplateLabel');
    if (label) label.textContent = isMissingPreset ? '我已了解，强行使用歌姬模板' : '使用歌姬模板';
    const missingMark = document.getElementById('vocalistTemplateMissingMark');
    if (missingMark) missingMark.style.display = isMissingPreset ? 'block' : 'none';
    const collapseGroup = document.getElementById('vocalistPresetCollapseGroup');
    if (collapseGroup) {
        collapseGroup.style.display = (!isCustomName && preset && preset.template && useTemplateChecked) ? 'block' : 'none';
    }
    const customTemplateGroup = document.getElementById('vocalistCustomTemplateGroup');
    if (customTemplateGroup) {
        customTemplateGroup.style.display = (useTemplateChecked && (isCustomName || isMissingPreset)) ? 'block' : 'none';
    }
}

function handleVocalistNameChange() {
    const nameSelect = document.getElementById('vocalistNameSelect');
    const isCustom = nameSelect.value === '__custom__';
    const templateInput = document.getElementById('vocalistTemplateNameInput');
    const foldSelect = document.getElementById('vocalistTemplateFoldTypeSelect');
    const stateSelect = document.getElementById('vocalistTemplateStateSelect');
    const useTemplateCheckbox = document.getElementById('vocalistUseTemplateCheckbox');
    if (isCustom) {
        templateInput.value = '';
        foldSelect.value = 'state';
        stateSelect.value = 'default';
        if (useTemplateCheckbox) {
            useTemplateCheckbox.checked = false;
            useTemplateCheckbox.disabled = false;
        }
    } else {
        const preset = getVocalistPreset(nameSelect.value);
        if (preset) {
            templateInput.value = preset.template || '';
            foldSelect.value = preset.foldType || 'state';
            stateSelect.value = 'default';
            updateVocalistCollapseOptions(preset, null);
            if (useTemplateCheckbox) {
                useTemplateCheckbox.checked = !!preset.template;
                useTemplateCheckbox.disabled = false;
            }
        }
    }
    populateEngineSelectForVocalist(nameSelect.value, null);
    updateVocalistModalVisibility();
}

function handleVocalistEngineChange() {
    updateVocalistModalVisibility();
}

function openVocalistModal(itemId) {
    const modal = document.getElementById('vocalistModal');
    if (!modal) return;
    populateVocalistModalSelects();
    vocalistModalEditingId = itemId !== undefined ? itemId : null;
    const title = document.getElementById('vocalistModalTitle');
    title.textContent = itemId !== undefined ? '编辑歌姬' : '添加歌姬';
    const nameSelect = document.getElementById('vocalistNameSelect');
    const customName = document.getElementById('vocalistNameCustom');
    const customEngine = document.getElementById('vocalistEngineCustom');
    const ljInput = document.getElementById('vocalistLjInput');
    const useTemplateCheckbox = document.getElementById('vocalistUseTemplateCheckbox');
    const templateInput = document.getElementById('vocalistTemplateNameInput');
    const foldSelect = document.getElementById('vocalistTemplateFoldTypeSelect');
    const stateSelect = document.getElementById('vocalistTemplateStateSelect');
    const collapseSelect = document.getElementById('vocalistTemplateCollapseSelect');
    let selectedEngine = null;

    if (itemId !== undefined) {
        const item = vocalistState.find(i => String(i.id) === String(itemId));
        if (item) {
            const namePreset = getVocalistPreset(item.name);
            if (namePreset) {
                nameSelect.value = namePreset.name;
                customName.value = '';
            } else {
                nameSelect.value = '__custom__';
                customName.value = item.name;
            }
            selectedEngine = item.engine;
            ljInput.checked = !!item.lj;
            templateInput.value = item.template || '';
            foldSelect.value = item.templateFoldType === 'positional' ? 'positional' : 'state';
            stateSelect.value = item.templateState || 'default';
            if (useTemplateCheckbox) {
                useTemplateCheckbox.checked = !!item.template;
                useTemplateCheckbox.disabled = false;
            }
            if (namePreset) {
                updateVocalistCollapseOptions(namePreset, item.templateState === 'default' ? null : item.templateState);
            }
        }
    } else {
        const firstPreset = VOCALIST_PRESETS[0];
        nameSelect.value = firstPreset.name;
        customName.value = '';
        customEngine.value = '';
        ljInput.checked = false;
        templateInput.value = firstPreset.template || '';
        foldSelect.value = firstPreset.foldType || 'state';
        stateSelect.value = 'default';
        updateVocalistCollapseOptions(firstPreset, null);
        if (useTemplateCheckbox) {
            useTemplateCheckbox.checked = !!firstPreset.template;
            useTemplateCheckbox.disabled = false;
        }
    }
    populateEngineSelectForVocalist(nameSelect.value, selectedEngine);
    updateVocalistModalVisibility();
    modal.style.display = 'flex';
}

function closeVocalistModal() {
    const modal = document.getElementById('vocalistModal');
    if (modal) modal.style.display = 'none';
    vocalistModalEditingId = null;
}

function saveVocalistModal() {
    const nameSelect = document.getElementById('vocalistNameSelect');
    const engineSelect = document.getElementById('vocalistEngineSelect');
    const isCustomName = nameSelect.value === '__custom__';
    const name = isCustomName
        ? document.getElementById('vocalistNameCustom').value.trim()
        : nameSelect.value;
    if (!name) {
        showToast('请选择或填写歌姬名称！', 'error');
        return;
    }
    const engine = engineSelect.value === '__custom__'
        ? document.getElementById('vocalistEngineCustom').value.trim()
        : engineSelect.value;
    if (!engine) {
        showToast('请选择或填写合成引擎！', 'error');
        return;
    }
    const preset = isCustomName ? null : getVocalistPreset(nameSelect.value);
    let template;
    let templateFoldType;
    let templateState;
    let useTemplate;
    const useTemplateChecked = !!document.getElementById('vocalistUseTemplateCheckbox').checked;
    if (preset && preset.template) {
        useTemplate = useTemplateChecked;
        template = useTemplate ? preset.template : '';
        templateFoldType = preset.foldType || 'state';
        const collapseSelect = document.getElementById('vocalistTemplateCollapseSelect');
        const defaultState = templateFoldType === 'positional' ? 'expanded' : 'collapsed';
        templateState = useTemplate
            ? (collapseSelect && (collapseSelect.value === 'expanded' || collapseSelect.value === 'collapsed') ? collapseSelect.value : defaultState)
            : 'default';
    } else {
        useTemplate = useTemplateChecked;
        const inputTemplateName = document.getElementById('vocalistTemplateNameInput').value.trim();
        const fallbackTemplateName = preset ? preset.name : name;
        template = useTemplate ? (inputTemplateName || fallbackTemplateName) : '';
        templateFoldType = document.getElementById('vocalistTemplateFoldTypeSelect').value === 'positional' ? 'positional' : 'state';
        const selectedState = document.getElementById('vocalistTemplateStateSelect').value;
        templateState = useTemplate && ['default', 'collapsed', 'expanded'].includes(selectedState) ? selectedState : 'default';
    }
    let lj = isCustomName && document.getElementById('vocalistLjInput').checked;
    if (getVocalistPreset(name)) lj = false;
    const presetId = isCustomName ? null : nameSelect.value;
    if (vocalistModalEditingId !== null) {
        const item = vocalistState.find(i => String(i.id) === String(vocalistModalEditingId));
        if (item) {
            item.name = name;
            item.engine = engine;
            item.template = template;
            item.templateFoldType = templateFoldType;
            item.templateState = templateState;
            item.lj = lj;
            item.presetId = presetId;
            item.useTemplate = useTemplate;
        }
    } else {
        vocalistState.push({
            id: vocalistItemId++,
            name,
            engine,
            template,
            lj,
            templateFoldType,
            templateState,
            presetId,
            useTemplate
        });
    }
    renderVocalistList();
    closeVocalistModal();
}

function formatVocalistTemplateCall(vocalist) {
    const template = (vocalist.template || '').trim();
    if (!template) return '';
    const foldType = vocalist.templateFoldType === 'positional' ? 'positional' : 'state';
    const state = vocalist.templateState || 'default';
    let param = '';
    if (state === 'expanded' && foldType === 'state') {
        param = '|state=uncollapsed';
    } else if (state === 'collapsed' && foldType === 'positional') {
        param = '|collapsed';
    }
    return `{{${template}${param}}}`;
}

function addMvVersionItem() {
    const mvList = document.getElementById('mvList');
    const itemId = mvItemId++;
    
    const mvItem = document.createElement('div');
    mvItem.className = 'mv-item';
    mvItem.draggable = true;
    mvItem.dataset.itemId = itemId;
    
    mvItem.innerHTML = `
        <span class="drag-handle">☰</span>
        <input type="text" class="mv-version" placeholder="版本名（如：本家Remix）" data-field="mvVersion">
        <input type="text" class="mv-id" placeholder="BV号" data-field="mvId">
        <input type="text" class="mv-extra-params" placeholder="额外参数（可选，如 page=2）" data-field="mvExtraParams">
        <button type="button" class="btn-remove" onclick="removeMvItem(${itemId})">×</button>
    `;
    
    mvList.appendChild(mvItem);
    
    mvItem.addEventListener('dragstart', handleMvDragStart);
    mvItem.addEventListener('dragend', handleMvDragEnd);
    mvItem.addEventListener('dragover', handleMvDragOver);
    mvItem.addEventListener('drop', handleMvDrop);
}

function removeMvItem(itemId) {
    const mvItem = document.querySelector(`.mv-item[data-item-id="${itemId}"]`);
    if (mvItem && !mvItem.classList.contains('mv-item-original')) {
        mvItem.remove();
    }
}

function handleMvDragStart(e) {
    draggingElement = this;
    this.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', this.dataset.itemId);
}

function handleMvDragEnd(e) {
    draggingElement = null;
    this.classList.remove('dragging');
}

function handleMvDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
}

function handleMvDrop(e) {
    e.preventDefault();
    const draggingItem = draggingElement;
    const mvList = document.getElementById('mvList');
    
    if (draggingItem && this !== draggingItem && draggingItem.parentNode === mvList && !this.classList.contains('mv-item-original')) {
        const items = [...mvList.querySelectorAll('.mv-item')];
        const draggingIndex = items.indexOf(draggingItem);
        const targetIndex = items.indexOf(this);
        
        if (draggingIndex < targetIndex) {
            this.parentNode.insertBefore(draggingItem, this.nextSibling);
        } else {
            this.parentNode.insertBefore(draggingItem, this);
        }
    }
}

function getMvData() {
    const mvItems = document.querySelectorAll('.mv-item');
    const mvData = [];
    
    mvItems.forEach(item => {
        const isOriginal = item.classList.contains('mv-item-original');
        const versionInput = item.querySelector('[data-field="mvVersion"]');
        const idInput = item.querySelector('[data-field="mvId"]');
        const extraParamsInput = item.querySelector('[data-field="mvExtraParams"]');
        
        const version = isOriginal ? '原曲' : (versionInput ? versionInput.value.trim() : '');
        const id = idInput ? idInput.value.trim() : '';
        const extraParams = extraParamsInput ? extraParamsInput.value.trim() : '';
        mvData.push({ version, id, isOriginal, extraParams });
    });
    
    return mvData;
}

function toggleDeletedFinalView(platform) {
    const deleted = document.getElementById(platform + 'Deleted');
    const finalViewGroup = document.getElementById(platform + 'FinalViewGroup');
    if (deleted && finalViewGroup) {
        finalViewGroup.style.display = deleted.checked ? 'block' : 'none';
    }
}

function initOtherSubmissionsList() {
    const list = document.getElementById('otherSubmissionsList');
    if (list) {
        list.innerHTML = '';
    }
}

function addOtherSubmissionItem() {
    const list = document.getElementById('otherSubmissionsList');
    const itemId = otherSubmissionItemId++;

    const submissionItem = document.createElement('div');
    submissionItem.className = 'other-submission-item';
    submissionItem.draggable = true;
    submissionItem.dataset.itemId = itemId;

    submissionItem.innerHTML = `
        <span class="drag-handle">☰</span>
        <div class="other-submission-content">
            <div class="other-submission-row">
                <div class="form-group" style="flex: 1;">
                    <select class="other-submission-platform" data-field="platform">
                                <option value="nnd">niconico</option>
                                <option value="yt">YouTube</option>
                                <option value="bb">bilibili</option>
                                <option value="ac">AcFun</option>
                                <option value="wyy">网易云音乐</option>
                            </select>
                </div>
                <div class="form-group" style="flex: 1;">
                    <input type="text" class="other-submission-id" data-field="id" placeholder="稿件ID">
                </div>
            </div>
            <div class="other-submission-row">
                <div class="form-group" style="flex: 1;">
                    <input type="text" class="other-submission-version" data-field="version" placeholder="版本（可选）">
                </div>
                <div class="form-group" style="flex: 1;">
                    <label class="checkbox-label standalone">
                        <input type="checkbox" class="other-submission-deleted" data-field="deleted" onchange="toggleOtherSubmissionFinalView(this)">
                        <span>已删稿</span>
                    </label>
                </div>
                <div class="form-group other-submission-final-view-group" data-final-view-group style="display: none; flex: 1;">
                    <div class="other-submission-final-view-row">
                        <select class="other-submission-final-view-key" data-field="final-view-key" title="播放数参数名">
                            <option value="再生">再生</option>
                            <option value="count">count</option>
                        </select>
                        <input type="text" class="other-submission-final-view" data-field="final-view" placeholder="最终播放数">
                    </div>
                </div>
                <div class="form-group" style="flex: 1;">
                    <input type="text" class="other-submission-extra-class" data-field="extra-class" placeholder="卡片额外 class（可选）">
                </div>
            </div>
            <div class="other-submission-row">
                <div class="form-group" style="flex: 1;">
                    <div class="date-input-group unified-date-group">
                        <input type="date" class="other-submission-date-picker" data-field="date-picker" lang="zh-CN">
                        <input type="text" class="other-submission-date" data-field="date" placeholder="20070831">
                    </div>
                </div>
            </div>
            <div class="other-submission-row">
                <div class="form-group" style="flex: 1;">
                    <textarea class="other-submission-extra-params" data-field="extra-params" rows="2" placeholder="额外卡片参数（可选，每行一项，如 count=130,000+ 或 foo=bar）"></textarea>
                </div>
            </div>
        </div>
        <button type="button" class="btn-remove" onclick="removeOtherSubmissionItem(${itemId})">×</button>
    `;

    list.appendChild(submissionItem);

    const datePicker = submissionItem.querySelector('.other-submission-date-picker');
    const dateInput = submissionItem.querySelector('.other-submission-date');
    if (datePicker && dateInput) {
        datePicker.addEventListener('change', function() {
            if (this.value) {
                const [year, month, day] = this.value.split('-').map(Number);
                dateInput.value = `${year}年${month}月${day}日`;
            }
        });
        dateInput.addEventListener('input', function() {
            const value = this.value.trim();
            if (/^\d{8}$/.test(value)) {
                const year = value.substring(0, 4);
                const month = value.substring(4, 6);
                const day = value.substring(6, 8);
                this.value = `${year}年${parseInt(month)}月${parseInt(day)}日`;
            }
        });
    }

    submissionItem.addEventListener('dragstart', handleOtherSubmissionDragStart);
    submissionItem.addEventListener('dragend', handleOtherSubmissionDragEnd);
    submissionItem.addEventListener('dragover', handleOtherSubmissionDragOver);
    submissionItem.addEventListener('drop', handleOtherSubmissionDrop);
}

function toggleOtherSubmissionFinalView(checkbox) {
    const item = checkbox.closest('.other-submission-item');
    if (item) {
        const finalViewGroup = item.querySelector('[data-final-view-group]');
        if (finalViewGroup) {
            finalViewGroup.style.display = checkbox.checked ? 'flex' : 'none';
        }
    }
}

function removeOtherSubmissionItem(itemId) {
    const item = document.querySelector(`#otherSubmissionsList .other-submission-item[data-item-id="${itemId}"]`);
    if (item) {
        item.remove();
    }
}

function handleOtherSubmissionDragStart(e) {
    draggingElement = this;
    this.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', this.dataset.itemId);
}

function handleOtherSubmissionDragEnd(e) {
    draggingElement = null;
    this.classList.remove('dragging');
}

function handleOtherSubmissionDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
}

function handleOtherSubmissionDrop(e) {
    e.preventDefault();
    const draggingItem = draggingElement;
    const list = document.getElementById('otherSubmissionsList');

    if (draggingItem && this !== draggingItem && draggingItem.parentNode === list) {
        const items = [...list.querySelectorAll('.other-submission-item')];
        const draggingIndex = items.indexOf(draggingItem);
        const targetIndex = items.indexOf(this);

        if (draggingIndex < targetIndex) {
            this.parentNode.insertBefore(draggingItem, this.nextSibling);
        } else {
            this.parentNode.insertBefore(draggingItem, this);
        }
    }
}

function getOtherSubmissionsData() {
    const items = document.querySelectorAll('#otherSubmissionsList .other-submission-item');
    const submissions = [];
    items.forEach(item => {
        const platform = item.querySelector('[data-field="platform"]')?.value || '';
        const id = item.querySelector('[data-field="id"]')?.value || '';
        const date = item.querySelector('[data-field="date"]')?.value || '';
        const version = item.querySelector('[data-field="version"]')?.value || '';
        const deleted = item.querySelector('[data-field="deleted"]')?.checked || false;
        const finalView = item.querySelector('[data-field="final-view"]')?.value || '';
        const finalViewKey = item.querySelector('[data-field="final-view-key"]')?.value || '再生';
        const extraClass = item.querySelector('[data-field="extra-class"]')?.value.trim() || '';
        const extraParams = item.querySelector('[data-field="extra-params"]')?.value || '';
        submissions.push({
            platform,
            id,
            date,
            version,
            deleted,
            finalView,
            finalViewKey,
            extraClass,
            extraParams
        });
    });
    return submissions;
}

let otherSubmissionItemId = 0;

let staffItemId = 0;
const defaultStaffRoles = ['作词', '作曲', '编曲', '曲绘'];
const staffRoleOptions = [...defaultStaffRoles, '其他'];

function initStaffList() {
    const staffList = document.getElementById('staffList');
    staffList.innerHTML = '';
    
    defaultStaffRoles.forEach(role => {
        addStaffItem(role);
    });
}

function addStaffItem(defaultRole = '') {
    const staffList = document.getElementById('staffList');
    const itemId = staffItemId++;
    const isCustomRole = !!defaultRole && !staffRoleOptions.includes(defaultRole);
    const selectedRole = isCustomRole ? '其他' : defaultRole;
    
    const staffItem = document.createElement('div');
    staffItem.className = 'staff-item';
    staffItem.draggable = true;
    staffItem.dataset.itemId = itemId;
    
    staffItem.innerHTML = `
        <span class="drag-handle">☰</span>
        <select class="staff-role staff-role-select" data-field="role" onchange="handleStaffRoleChange(this, ${itemId})">
            <option value="">选择职位</option>
            <option value="作词" ${selectedRole === '作词' ? 'selected' : ''}>作词</option>
            <option value="作曲" ${selectedRole === '作曲' ? 'selected' : ''}>作曲</option>
            <option value="编曲" ${selectedRole === '编曲' ? 'selected' : ''}>编曲</option>
            <option value="曲绘" ${selectedRole === '曲绘' ? 'selected' : ''}>曲绘</option>
            <option value="其他" ${selectedRole === '其他' ? 'selected' : ''}>其他</option>
        </select>
        <input type="text" class="staff-role-other" placeholder="输入职位" data-field="roleOther" style="display: none;">
        <input type="text" class="staff-name" placeholder="名称" data-field="name">
        <div class="staff-options">
            <label class="checkbox-label">
                <input type="checkbox" data-field="lj">
                <span>{{lj}}</span>
            </label>
            <button type="button" class="btn-remove" onclick="removeStaffItem(${itemId})">×</button>
        </div>
    `;
    
    staffList.appendChild(staffItem);

    if (isCustomRole) {
        const roleOtherInput = staffItem.querySelector('[data-field="roleOther"]');
        roleOtherInput.value = defaultRole;
        roleOtherInput.style.display = 'block';
    }
    
    staffItem.addEventListener('dragstart', handleDragStart);
    staffItem.addEventListener('dragend', handleDragEnd);
    staffItem.addEventListener('dragover', handleDragOver);
    staffItem.addEventListener('drop', handleDrop);
}

function handleStaffRoleChange(selectElement, itemId) {
    const staffItem = document.querySelector(`.staff-item[data-item-id="${itemId}"]`);
    const roleOtherInput = staffItem.querySelector('[data-field="roleOther"]');
    
    if (selectElement.value === '其他') {
        roleOtherInput.style.display = 'block';
        roleOtherInput.focus();
    } else {
        roleOtherInput.style.display = 'none';
        roleOtherInput.value = '';
    }
}

function removeStaffItem(itemId) {
    const staffItem = document.querySelector(`.staff-item[data-item-id="${itemId}"]`);
    if (staffItem) {
        staffItem.remove();
    }
}

function handleDragStart(e) {
    draggingElement = this;
    this.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', this.dataset.itemId);
}

function handleDragEnd(e) {
    draggingElement = null;
    this.classList.remove('dragging');
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
}

function handleDrop(e) {
    e.preventDefault();
    const draggingItem = draggingElement;
    const staffList = document.getElementById('staffList');
    
    if (draggingItem && this !== draggingItem && draggingItem.parentNode === staffList) {
        const items = [...staffList.querySelectorAll('.staff-item')];
        const draggingIndex = items.indexOf(draggingItem);
        const targetIndex = items.indexOf(this);
        
        if (draggingIndex < targetIndex) {
            this.parentNode.insertBefore(draggingItem, this.nextSibling);
        } else {
            this.parentNode.insertBefore(draggingItem, this);
        }
    }
}

function getStaffData() {
    const staffItems = document.querySelectorAll('.staff-item');
    const staffData = [];
    
    staffItems.forEach(item => {
        let role = item.querySelector('[data-field="role"]').value;
        const roleOther = item.querySelector('[data-field="roleOther"]').value.trim();
        const name = item.querySelector('[data-field="name"]').value.trim();
        const lj = item.querySelector('[data-field="lj"]').checked;
        
        if (role === '其他' && roleOther) {
            role = roleOther;
        }
        staffData.push({ role, name, lj });
    });
    
    return staffData;
}

function formatNumberWithCommas(num) {
    if (!num) return '';
    const text = String(num).trim();
    if (!text) return '';
    // 纯数字（可带千位分隔符）才重新格式化；123.92万、1507+ 等带单位/后缀写法保持原样
    if (!/^\d{1,3}(?:,\d{3})*$|^\d+$/.test(text)) return text;
    return parseInt(text.replace(/,/g, ''), 10).toLocaleString();
}

function formatBilibiliVideoTemplate(id, extraParams) {
    const trimmedId = (id || '').trim();
    if (!trimmedId) return '';
    const params = (extraParams || '').trim().replace(/^\|+/, '');
    return `{{BilibiliVideo|id=${trimmedId}${params ? `|${params}` : ''}}}`;
}

function buildDeletedCardClass(extraClass) {
    const extra = (extraClass || '').trim();
    return extra ? `deleted ${extra}` : 'deleted';
}

function initDatePickers() {
    const datePairs = [
        ['nndDatePicker', 'nndDate'],
        ['bbDatePicker', 'bbDate'],
        ['ytDatePicker', 'ytDate'],
        ['albumReleaseDatePicker', 'albumReleaseDate']
    ];
    
    datePairs.forEach(([pickerId, inputId]) => {
        const picker = document.getElementById(pickerId);
        const input = document.getElementById(inputId);
        
        if (picker && input) {
            picker.addEventListener('change', function() {
                if (this.value) {
                    const [year, month, day] = this.value.split('-').map(Number);
                    input.value = `${year}年${month}月${day}日`;
                }
            });
            
            input.addEventListener('input', function() {
                const value = this.value.trim();
                if (/^\d{8}$/.test(value)) {
                    const year = value.substring(0, 4);
                    const month = value.substring(4, 6);
                    const day = value.substring(6, 8);
                    this.value = `${year}年${parseInt(month)}月${parseInt(day)}日`;
                }
            });
        }
    });
}

function toggleImageInfoMode() {
    const illustratorGroup = document.getElementById('illustratorGroup');
    const animatorGroup = document.getElementById('animatorGroup');
    const customGroup = document.getElementById('customImageInfoGroup');
    const mode = document.getElementById('imageInfoMode')?.value || 'illustrator';
    if (illustratorGroup) illustratorGroup.style.display = mode === 'illustrator' ? 'block' : 'none';
    if (animatorGroup) animatorGroup.style.display = mode === 'animator' ? 'block' : 'none';
    if (customGroup) customGroup.style.display = mode === 'custom' ? 'block' : 'none';
}

function toggleImageCreatorType() {
    toggleImageInfoMode();
}

function toggleChineseSongHint() {
    const songLanguage = document.getElementById('songLanguage').value;
    const hintBox = document.getElementById('chineseSongHint');
    
    if (songLanguage === '汉语') {
        hintBox.style.display = 'block';
    } else {
        hintBox.style.display = 'none';
    }
}

const SEGMENTED_SELECT_CONFIGS = {
    producerNationality: {
        selectId: 'producerNationality',
        previousInputId: 'producerNationalityPrevious',
        options: [
            { id: 'nationalityJapanBtn', value: '日本' },
            { id: 'nationalityChinaBtn', value: '中国' }
        ],
        otherButtonId: 'nationalityOtherBtn',
        otherGroupId: 'otherNationalityGroup',
        defaultValue: '日本'
    },
    songLanguage: {
        selectId: 'songLanguage',
        previousInputId: 'songLanguagePrevious',
        options: [
            { id: 'songLanguageJapaneseBtn', value: '日语' },
            { id: 'songLanguageChineseBtn', value: '汉语' },
            { id: 'songLanguageEnglishBtn', value: '英语' }
        ],
        otherButtonId: 'songLanguageOtherBtn',
        otherGroupId: 'songLanguageOtherGroup',
        defaultValue: '日语',
        onUpdate: function () { toggleChineseSongHint(); }
    },
    songType: {
        selectId: 'songType',
        previousInputId: 'songTypePrevious',
        options: [
            { id: 'songTypeOriginalBtn', value: '原创' },
            { id: 'songTypeCoverBtn', value: '翻唱' }
        ],
        otherButtonId: 'songTypeOtherBtn',
        otherGroupId: 'songTypeOtherGroup',
        defaultValue: '原创'
    }
};

function updateSegmentedSelectUI(config) {
    if (!config) return;
    const select = document.getElementById(config.selectId);
    const previousInput = document.getElementById(config.previousInputId);
    const otherBtn = document.getElementById(config.otherButtonId);
    const otherGroup = document.getElementById(config.otherGroupId);
    if (!select || !otherBtn || !otherGroup) return;
    const optionValues = config.options.map(option => option.value);
    let value = select.value;
    if (value !== '其它' && !optionValues.includes(value)) {
        value = config.defaultValue;
    }
    const isOther = value === '其它';
    if (isOther) {
        let previous = previousInput ? previousInput.value.trim() : '';
        if (!optionValues.includes(previous)) {
            previous = config.defaultValue;
            if (previousInput) previousInput.value = previous;
        }
    }
    select.value = value;
    config.options.forEach(option => {
        const button = document.getElementById(option.id);
        if (!button) return;
        button.style.display = isOther ? 'none' : '';
        const active = !isOther && value === option.value;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
    });
    otherGroup.style.display = isOther ? 'block' : 'none';
    otherBtn.classList.toggle('active', isOther);
    otherBtn.setAttribute('aria-pressed', String(isOther));
    if (config.onUpdate) config.onUpdate();
}

function selectSegmentedOption(configKey, value) {
    const config = SEGMENTED_SELECT_CONFIGS[configKey];
    if (!config) return;
    const select = document.getElementById(config.selectId);
    if (!select) return;
    const optionValues = config.options.map(option => option.value);
    const normalized = optionValues.includes(value) ? value : config.defaultValue;
    select.value = normalized;
    const previousInput = document.getElementById(config.previousInputId);
    if (previousInput) previousInput.value = normalized;
    updateSegmentedSelectUI(config);
}

function toggleSegmentedOtherMode(configKey) {
    const config = SEGMENTED_SELECT_CONFIGS[configKey];
    if (!config) return;
    const select = document.getElementById(config.selectId);
    if (!select) return;
    const optionValues = config.options.map(option => option.value);
    const previousInput = document.getElementById(config.previousInputId);
    if (select.value === '其它') {
        let previous = previousInput ? previousInput.value.trim() : '';
        if (!optionValues.includes(previous)) previous = config.defaultValue;
        select.value = previous;
        if (previousInput) previousInput.value = previous;
    } else {
        const previous = optionValues.includes(select.value) ? select.value : config.defaultValue;
        if (previousInput) previousInput.value = previous;
        select.value = '其它';
    }
    updateSegmentedSelectUI(config);
}

function updateProducerNationalityUI() {
    updateSegmentedSelectUI(SEGMENTED_SELECT_CONFIGS.producerNationality);
}

function toggleOtherNationality() {
    updateProducerNationalityUI();
}

function selectProducerNationality(value) {
    selectSegmentedOption('producerNationality', value);
}

function toggleNationalityOtherMode() {
    toggleSegmentedOtherMode('producerNationality');
}

function selectSongLanguage(value) {
    selectSegmentedOption('songLanguage', value);
}

function toggleSongLanguageOtherMode() {
    toggleSegmentedOtherMode('songLanguage');
}

function selectSongType(value) {
    selectSegmentedOption('songType', value);
}

function toggleSongTypeOtherMode() {
    toggleSegmentedOtherMode('songType');
}

function toggleVocaloidCollection() {
    const checkbox = document.getElementById('participateVocaloidCollection');
    const options = document.getElementById('vocaloidCollectionOptions');
    
    options.style.display = checkbox.checked ? 'block' : 'none';
}

function syncFormUI() {
    toggleEnglishNameField();
    updateCustomIntroStatus();
    updateSongNameCustomStatus();
    toggleLyricsTemplateOptions();
    toggleCustomColor();
    togglePostTextCredit();
    toggleImageInfoMode();
    toggleSongLanguageOther();
    toggleSongTypeOther();
    toggleOtherNationality();
    toggleVocaloidCollection();
    toggleTranslatorUser();
    togglePlatformInputs();
    toggleAlbumSongMode();
    ['nnd', 'bb', 'yt'].forEach(platform => toggleDeletedFinalView(platform));
    toggleAlbumReleaseDate();
    toggleTabsMode();
    toggleRemoveReferencesOption();
    toggleProducerEntryNameField();
    updateLyricsLineCount();
}

function getRawLyricsValue(id) {
    const el = document.getElementById(id);
    return el ? el.value : '';
}

function normalizeLyricsText(text) {
    return String(text === undefined || text === null ? '' : text).replace(/\r\n?/g, '\n');
}

function trimTrailingLyricsBlankLines(text) {
    return trimTrailingBlankLines(normalizeLyricsText(text));
}

function countLyricsLines(text) {
    const normalized = trimTrailingLyricsBlankLines(text);
    return normalized === '' ? 0 : normalized.split('\n').length;
}

function isLyricsFuriganaEffective(templateValue) {
    const checkbox = document.getElementById('useFurigana');
    return !!(checkbox && checkbox.checked) && !isRomaLyricsTemplateValue(templateValue);
}

function updateLyricsFuriganaAvailability(templateValue) {
    const checkbox = document.getElementById('useFurigana');
    const label = document.getElementById('furiganaLabel');
    const isRoma = isRomaLyricsTemplateValue(templateValue);
    if (checkbox) checkbox.disabled = isRoma;
    if (label) {
        label.classList.toggle('disabled', isRoma);
        label.title = isRoma
            ? 'Roma / Roma-hover 模板通过 photrans 自动生成 ruby，不能同时使用振假名（勾选将被忽略）'
            : '';
    }
}

function updateLyricsBranchSyntaxHint(templateValue) {
    const hint = document.getElementById('lyricsBranchSyntaxHint');
    if (!hint) return;
    const value = templateValue || getCurrentLyricsTemplateValue();
    const parts = [];
    if (isColorsLyricsTemplateValue(value)) {
        parts.push('<strong>颜色标记：</strong><code>@1</code>、<code>@2</code>… 或 <code>@[别名]</code> 从标记处生效到行尾或下一个 <code>@</code>；字面 <code>@</code>、<code>$</code>、数字或 <code>[</code> 前加 <code>$</code> 转义；渐变函数（lg/rg/rlg/rrg/co/rb）方向参数不加 <code>to</code>。');
        if (isLyricsMultiTemplateValue(value)) {
            parts.push('Multi 的颜色解析需要开启“启用多歌手颜色解析”（Colors+Multi 自动开启），并在对应译文卡片勾选“解析颜色标记”。');
        }
    }
    if (isHoverLyricsTemplateValue(value)) {
        parts.push('<strong>悬停标记：</strong><code>#HoverWithNextLine</code> 使本行与下一行一同高亮，<code>#NoHover</code> 取消本行高亮；原文与译文对应行需保持一致。');
    }
    if (isRomaLyricsTemplateValue(value)) {
        parts.push('<strong>Roma：</strong>罗马字歌词必须与原文逐行对应（空行也需保留占位）；设置 <code>name</code> 时需启用 Roma 折叠按钮。');
    }
    if (!parts.length) {
        hint.style.display = 'none';
        hint.innerHTML = '';
        return;
    }
    hint.style.display = 'block';
    hint.innerHTML = parts.join('<br>');
}

function getLyricsHoverMarkerSignature(line) {
    const text = line || '';
    return (text.includes('#NoHover') ? 'N' : '') + (text.includes('#HoverWithNextLine') ? 'H' : '');
}

function updateLyricsHoverMarkerWarning(templateValue, originalText, translatedText) {
    const box = document.getElementById('lyricsHoverWarning');
    const textEl = document.getElementById('lyricsHoverWarningText');
    if (!box || !textEl) return;
    if (!isHoverLyricsTemplateValue(templateValue)) {
        box.style.display = 'none';
        textEl.textContent = '';
        return;
    }
    const original = trimTrailingLyricsBlankLines(originalText);
    const translated = trimTrailingLyricsBlankLines(translatedText);
    if (!original || !translated) {
        box.style.display = 'none';
        textEl.textContent = '';
        return;
    }
    const originalLines = original.split('\n');
    const translatedLines = translated.split('\n');
    const commonLength = Math.min(originalLines.length, translatedLines.length);
    const mismatches = [];
    for (let i = 0; i < commonLength; i++) {
        if (getLyricsHoverMarkerSignature(originalLines[i]) !== getLyricsHoverMarkerSignature(translatedLines[i])) {
            mismatches.push(i + 1);
        }
    }
    if (!mismatches.length) {
        box.style.display = 'none';
        textEl.textContent = '';
        return;
    }
    const lineList = mismatches.slice(0, 8).join('、') + (mismatches.length > 8 ? ' 等' : '');
    box.style.display = 'flex';
    textEl.textContent = `悬停标记不一致：原文与译文第 ${lineList} 行的 #HoverWithNextLine / #NoHover 标记不同，可能导致行分组错位。`;
}

function updateLyricsValidation() {
    const box = document.getElementById('lyricsValidationWarning');
    const textEl = document.getElementById('lyricsValidationWarningText');
    if (!box || !textEl) return;
    const issues = getLyricsValidationIssues();
    const parts = [];
    issues.errors.forEach(msg => parts.push(`错误：${msg}`));
    issues.warnings.forEach(msg => parts.push(`提示：${msg}`));
    if (!parts.length) {
        box.style.display = 'none';
        textEl.textContent = '';
        return;
    }
    box.style.display = 'flex';
    box.classList.toggle('validation-warning-only', issues.errors.length === 0);
    textEl.textContent = parts.join('；');
}

function getLyricsValidationIssues() {
    const template = getCurrentLyricsTemplateValue();
    const isMulti = isLyricsMultiTemplateValue(template);
    const isRoma = isRomaLyricsTemplateValue(template);
    const errors = [];
    const warnings = [];
    const pushError = msg => { if (msg && !errors.includes(msg)) errors.push(msg); };
    const pushWarning = msg => { if (msg && !warnings.includes(msg)) warnings.push(msg); };
    const advParams = getAdvancedParamsData('lyrics').filter(param => !param.key.startsWith('__'));
    const advMap = {};
    advParams.forEach(param => { advMap[param.key] = param.value; });

    const originalRaw = getRawLyricsValue('lyricsOriginal');
    const photransRaw = getRawLyricsValue('lyricsPhotrans');
    const originalCount = countLyricsLines(originalRaw);
    const photransCount = countLyricsLines(photransRaw);

    if (template === 'LyricsKai/colors/hover' && !String(advMap.colors || '').trim()) {
        pushError('LyricsKai/colors/hover 模板需要填写 colors 参数（在歌词高级参数中），否则会触发模板维护提示。');
    }

    if (isRoma) {
        if (originalCount > 0 && photransCount === 0) {
            pushError('Roma 模板必须填写与原文逐行对应的罗马字歌词（photrans）。');
        } else if (originalCount > 0 && photransCount > 0 && photransCount !== originalCount) {
            pushError(`罗马字歌词（${photransCount}行）必须与原文（${originalCount}行）逐行一致（包括空行占位）。`);
        }
        const furiganaCheckbox = document.getElementById('useFurigana');
        if (furiganaCheckbox && furiganaCheckbox.checked) {
            pushWarning('Roma 模板会自动生成 ruby 注音，已忽略“振假名”勾选。');
        }
        const romaName = getRawLyricsValue('lyricsRomaName').trim();
        const romaButtonEnabled = !!document.getElementById('lyricsRomaButtonEnabled')?.checked;
        if (romaName && !romaButtonEnabled) {
            pushError('设置了 Roma 折叠标签名称（name）时，需要同时勾选“输出 Roma 折叠按钮”。');
        }
    }

    const reservedKeys = new Set();
    if (isMulti) {
        reservedKeys.add('original');
        reservedKeys.add('colorsMode');
        reservedKeys.add('errMsg');
        const versions = getLyricsMultiVersionsData();
        const safeNames = getSafeLyricsMultiVersionNames(versions);
        safeNames.forEach(name => {
            reservedKeys.add(name);
            reservedKeys.add(`${name}lang`);
            reservedKeys.add(`${name}style`);
            reservedKeys.add(`${name}Colors`);
        });
    } else {
        reservedKeys.add('original');
        reservedKeys.add('translated');
        if (isRoma) {
            reservedKeys.add('photrans');
            reservedKeys.add('fold');
            reservedKeys.add('name');
        }
    }

    advParams.forEach(param => {
        const key = param.key;
        if (isMulti && key === 'colorsMode') {
            pushError('高级参数“colorsMode”与 Multi 颜色解析开关冲突，请使用“启用多歌手颜色解析”复选框或 Colors+Multi 分支。');
            return;
        }
        if (isMulti && key === 'errMsg') {
            pushError('高级参数“errMsg”与 Multi 调试开关冲突，请使用“不显示模板错误提示”复选框。');
            return;
        }
        if (reservedKeys.has(key)) {
            pushError(`高级参数“${key}”与页面自动生成的参数冲突，请移除该高级参数并使用对应的专用控件。`);
            return;
        }
        if (!isMulti && key === 'colorsMode') {
            pushError('colorsMode 仅 Multi 模板有效（Colors+Multi 会自动开启），非 Multi 模板不支持且会意外影响 hasRuby 检测。');
            return;
        }
        if (key === 'author') {
            pushWarning('author 为模板文档遗留项，当前模块源码不读取，不会生效。');
            return;
        }
        if (key === 'templatestyles' && template !== 'LyricsKai/hover' && template !== 'LyricsKai/colors/hover') {
            pushWarning('templatestyles 仅对 LyricsKai/hover 与 LyricsKai/colors/hover 生效，当前模板已忽略该参数。');
            return;
        }
        if (isMulti && ['photrans', 'fold', 'name'].includes(key)) {
            pushWarning(`参数“${key}”不适用于 Multi 模板，已忽略。`);
            return;
        }
        if (!isRoma && ['photrans', 'fold', 'name'].includes(key)) {
            pushWarning(`参数“${key}”仅 Roma / Roma-hover 模板支持，当前模板已忽略。`);
            return;
        }
        const entry = getAdvancedParamEntry('lyrics', key);
        if (entry && entry.key !== '__custom__' && !isAdvancedParamAvailableForBranch(key, template)) {
            pushWarning(`高级参数“${key}”在当前模板中不生效，已忽略。`);
        }
    });

    if (isMulti) {
        const versions = getLyricsMultiVersionsData();
        const safeNames = getSafeLyricsMultiVersionNames(versions);
        versions.forEach((version, index) => {
            const rawName = String(version.name || '').trim();
            const safeName = safeNames[index];
            if (rawName !== safeName) {
                if (!rawName) {
                    pushWarning(`第 ${index + 1} 张译文未命名，已自动使用“${safeName}”。`);
                } else {
                    pushWarning(`译文名称“${rawName}”已自动规范为“${safeName}”（非法字符、保留名称或重名）。`);
                }
            }
        });
        const colorModeEnabled = isLyricsMultiColorModeEnabled(template);
        if (colorModeEnabled && !String(advMap.colors || '').trim()) {
            pushWarning('已开启多歌手颜色解析但未填写 colors 参数，@n 等颜色标记可能不会生效。');
        }
        if (!colorModeEnabled && versions.some(version => version.colors)) {
            pushWarning('有译文卡片勾选了“解析颜色标记”，但未开启“启用多歌手颜色解析”，颜色标记不会生效。');
        }
    }

    return { errors, warnings };
}

function updateLyricsLineCount() {
    const originalEl = document.getElementById('lyricsOriginal');
    const translatedEl = document.getElementById('lyricsTranslated');
    const photransEl = document.getElementById('lyricsPhotrans');
    const templateEl = document.getElementById('lyricsTemplate');
    const original = originalEl ? originalEl.value : '';
    const translated = translatedEl ? translatedEl.value : '';
    const photrans = photransEl ? photransEl.value : '';
    const templateValue = templateEl ? templateEl.value : 'LyricsKai';
    const isMulti = isLyricsMultiTemplateValue(templateValue);
    const originalLines = countLyricsLines(original);
    const translatedLines = countLyricsLines(translated);
    const photransLines = countLyricsLines(photrans);

    const originalCountEl = document.getElementById('originalLineCount');
    const translatedCountEl = document.getElementById('translatedLineCount');
    const photransCountEl = document.getElementById('photransLineCount');
    const warningBox = document.getElementById('lyricsLineWarning');
    const warningText = document.getElementById('lyricsLineWarningText');

    [originalCountEl, translatedCountEl, photransCountEl].forEach(el => {
        if (!el) return;
        el.classList.remove('error');
    });
    const multiCards = isMulti ? getLyricsMultiCards() : [];
    multiCards.forEach(card => {
        const countEl = card.querySelector('.lyrics-multi-line-count');
        updateLyricsMultiCardLineCount(card);
        if (countEl) countEl.classList.remove('error');
    });
    if (originalCountEl) originalCountEl.textContent = originalLines > 0 ? `(${originalLines}行)` : '';
    if (translatedCountEl) {
        translatedCountEl.textContent = !isMulti && translatedLines > 0 ? `(${translatedLines}行)` : '';
    }
    const isRoma = isRomaLyricsTemplateValue(templateValue);
    if (photransCountEl) {
        if (isRoma && originalLines > 0 && photransLines === 0) {
            photransCountEl.textContent = '(0行)';
            photransCountEl.classList.add('error');
        } else {
            photransCountEl.textContent = photransLines > 0 ? `(${photransLines}行)` : '';
        }
    }

    const counts = [];
    if (originalLines > 0) counts.push({ label: '原文', count: originalLines, el: originalCountEl });
    if (isMulti) {
        multiCards.forEach((card, index) => {
            const content = card._lyricsContent || '';
            const lines = countLyricsLines(content);
            if (lines > 0) {
                const nameInput = card.querySelector('[data-field="name"]');
                const label = (nameInput && nameInput.value.trim()) || `译文${index + 1}`;
                counts.push({ label, count: lines, el: card.querySelector('.lyrics-multi-line-count') });
            }
        });
    } else if (translatedLines > 0) {
        counts.push({ label: '译文', count: translatedLines, el: translatedCountEl });
    }
    if (isRoma && photransLines > 0) counts.push({ label: '罗马字', count: photransLines, el: photransCountEl });

    const mismatch = counts.length > 1 && counts.some(item => item.count !== counts[0].count);
    if (mismatch) {
        counts.forEach(item => { if (item.el) item.el.classList.add('error'); });
        if (warningBox) warningBox.style.display = 'flex';
        if (warningText) warningText.textContent = `歌词行数不一致：${counts.map(item => isMulti ? `${item.label} ${item.count}行` : `${item.label}${item.count}行`).join('，')}`;
    } else if (warningBox) {
        warningBox.style.display = 'none';
    }

    updateLyricsHoverMarkerWarning(templateValue, original, translated);
    updateLyricsValidation();
}

function getFormValue(id) {
    const element = document.getElementById(id);
    return element ? element.value.trim() : '';
}

let photransSelectionRange = null;
let photransBubbleFrame = null;
let photransMirrorElement = null;

function getPhotransMirrorElement() {
    if (photransMirrorElement && photransMirrorElement.parentNode) {
        return photransMirrorElement;
    }
    let mirror = document.getElementById('photransSelectionMirror');
    if (!mirror) {
        mirror = document.createElement('div');
        mirror.id = 'photransSelectionMirror';
        mirror.setAttribute('aria-hidden', 'true');
        const baseStyle = {
            position: 'fixed',
            visibility: 'hidden',
            pointerEvents: 'none',
            zIndex: '-1',
            overflow: 'hidden',
            boxSizing: 'border-box',
            borderStyle: 'solid',
            borderColor: 'transparent',
            margin: '0'
        };
        Object.keys(baseStyle).forEach(key => {
            mirror.style[key] = baseStyle[key];
        });
        document.body.appendChild(mirror);
    }
    photransMirrorElement = mirror;
    return mirror;
}

function hidePhotransBubble() {
    const bubble = document.getElementById('photransSelectionBubble');
    photransSelectionRange = null;
    if (!bubble) return;
    bubble.style.display = 'none';
    bubble.style.visibility = '';
    bubble.setAttribute('aria-hidden', 'true');
}

function getTextareaSelectionAnchor(textarea, end) {
    const rect = textarea.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const computed = getComputedStyle(textarea);
    const mirror = getPhotransMirrorElement();
    const borderLeft = parseFloat(computed.borderLeftWidth) || 0;
    const borderRight = parseFloat(computed.borderRightWidth) || 0;
    const borderTop = parseFloat(computed.borderTopWidth) || 0;
    const borderBottom = parseFloat(computed.borderBottomWidth) || 0;
    const mirrorWidth = textarea.clientWidth + borderLeft + borderRight;
    const mirrorHeight = textarea.clientHeight + borderTop + borderBottom;

    mirror.style.left = `${rect.left}px`;
    mirror.style.top = `${rect.top}px`;
    mirror.style.width = `${mirrorWidth}px`;
    mirror.style.height = `${mirrorHeight}px`;
    mirror.style.paddingTop = computed.paddingTop;
    mirror.style.paddingRight = computed.paddingRight;
    mirror.style.paddingBottom = computed.paddingBottom;
    mirror.style.paddingLeft = computed.paddingLeft;
    mirror.style.borderTopWidth = computed.borderTopWidth;
    mirror.style.borderRightWidth = computed.borderRightWidth;
    mirror.style.borderBottomWidth = computed.borderBottomWidth;
    mirror.style.borderLeftWidth = computed.borderLeftWidth;
    mirror.style.fontFamily = computed.fontFamily;
    mirror.style.fontSize = computed.fontSize;
    mirror.style.fontWeight = computed.fontWeight;
    mirror.style.fontStyle = computed.fontStyle;
    mirror.style.fontVariant = computed.fontVariant;
    mirror.style.letterSpacing = computed.letterSpacing;
    mirror.style.wordSpacing = computed.wordSpacing;
    mirror.style.lineHeight = computed.lineHeight;
    mirror.style.textAlign = computed.textAlign;
    mirror.style.textIndent = computed.textIndent;
    mirror.style.textTransform = computed.textTransform;
    mirror.style.tabSize = computed.tabSize;
    mirror.style.direction = computed.direction;
    mirror.style.whiteSpace = computed.whiteSpace && computed.whiteSpace !== 'normal' ? computed.whiteSpace : 'pre-wrap';
    mirror.style.overflowWrap = computed.overflowWrap || 'break-word';
    mirror.style.wordBreak = computed.wordBreak;

    mirror.textContent = '';
    const beforeNode = document.createTextNode(textarea.value.slice(0, end));
    const marker = document.createElement('span');
    marker.textContent = '\u200b';
    const afterNode = document.createTextNode(textarea.value.slice(end));
    mirror.appendChild(beforeNode);
    mirror.appendChild(marker);
    mirror.appendChild(afterNode);
    mirror.scrollTop = textarea.scrollTop;
    mirror.scrollLeft = textarea.scrollLeft;

    const markerRect = marker.getBoundingClientRect();
    if (!markerRect.width && !markerRect.height) return null;
    const contentLeft = rect.left + borderLeft;
    const contentRight = rect.right - borderRight;
    const contentTop = rect.top + borderTop;
    const contentBottom = rect.bottom - borderBottom;
    if (
        markerRect.left < contentLeft - 1 ||
        markerRect.left > contentRight + 1 ||
        markerRect.bottom < contentTop - 1 ||
        markerRect.top > contentBottom + 1
    ) {
        return null;
    }
    return {
        left: markerRect.left,
        top: markerRect.top,
        bottom: markerRect.bottom
    };
}

function getPhotransTargetTextarea() {
    const originalModal = document.getElementById('lyricsOriginalEditorModal');
    if (originalModal && originalModal.style.display !== 'none') {
        const modalTextarea = document.getElementById('originalEditorTextarea');
        if (modalTextarea) return modalTextarea;
    }
    return document.getElementById('lyricsOriginal');
}

function updatePhotransBubble() {
    const textarea = getPhotransTargetTextarea();
    const bubble = document.getElementById('photransSelectionBubble');
    const assistCheckbox = document.getElementById('photransAssistEnabled');
    if (!textarea || !bubble) return;
    if (!assistCheckbox || !assistCheckbox.checked) {
        hidePhotransBubble();
        return;
    }
    if (document.activeElement !== textarea) {
        hidePhotransBubble();
        return;
    }
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    if (start === null || end === null || start === end) {
        hidePhotransBubble();
        return;
    }
    const rect = textarea.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0 || rect.bottom < 0 || rect.top > window.innerHeight || rect.right < 0 || rect.left > window.innerWidth) {
        hidePhotransBubble();
        return;
    }
    const anchor = getTextareaSelectionAnchor(textarea, end);
    if (!anchor) {
        hidePhotransBubble();
        return;
    }
    photransSelectionRange = { start, end };

    const gap = 6;
    const viewportMargin = 8;
    bubble.style.display = 'inline-flex';
    bubble.style.visibility = 'hidden';
    bubble.style.left = '0px';
    bubble.style.top = '0px';
    const bubbleWidth = bubble.offsetWidth;
    const bubbleHeight = bubble.offsetHeight;
    let left = anchor.left;
    let top = anchor.bottom + gap;
    if (top + bubbleHeight > window.innerHeight - viewportMargin) {
        top = anchor.top - bubbleHeight - gap;
    }
    left = Math.min(Math.max(viewportMargin, left), Math.max(viewportMargin, window.innerWidth - bubbleWidth - viewportMargin));
    top = Math.min(Math.max(viewportMargin, top), Math.max(viewportMargin, window.innerHeight - bubbleHeight - viewportMargin));
    bubble.style.left = `${left}px`;
    bubble.style.top = `${top}px`;
    bubble.style.visibility = 'visible';
    bubble.setAttribute('aria-hidden', 'false');
}

function schedulePhotransBubbleUpdate() {
    if (photransBubbleFrame) return;
    photransBubbleFrame = window.requestAnimationFrame(function () {
        photransBubbleFrame = null;
        updatePhotransBubble();
    });
}

function applyPhotransToSelection() {
    const textarea = getPhotransTargetTextarea();
    const assistCheckbox = document.getElementById('photransAssistEnabled');
    if (!textarea) return;
    if (!assistCheckbox || !assistCheckbox.checked) {
        hidePhotransBubble();
        return;
    }
    let start = textarea.selectionStart;
    let end = textarea.selectionEnd;
    if ((start === null || end === null || start === end) && photransSelectionRange) {
        start = photransSelectionRange.start;
        end = photransSelectionRange.end;
    }
    if (start === null || end === null || start === end) {
        hidePhotransBubble();
        return;
    }
    const value = textarea.value;
    start = Math.max(0, Math.min(start, value.length));
    end = Math.max(0, Math.min(end, value.length));
    if (end <= start) {
        hidePhotransBubble();
        return;
    }
    const selectedText = value.slice(start, end);
    const prefix = '{{photrans|';
    const replacement = `${prefix}${selectedText}|}}`;
    const cursorPosition = start + prefix.length + selectedText.length + 1;
    textarea.focus();
    textarea.setSelectionRange(start, end);
    let inserted = false;
    try {
        inserted = document.execCommand('insertText', false, replacement);
    } catch (e) {
        inserted = false;
    }
    if (!inserted) {
        textarea.setRangeText(replacement, start, end, 'end');
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
    }
    textarea.setSelectionRange(cursorPosition, cursorPosition);
    hidePhotransBubble();
}

function initPhotransSelectionBubble() {
    const mainTextarea = document.getElementById('lyricsOriginal');
    const modalTextarea = document.getElementById('originalEditorTextarea');
    const bubble = document.getElementById('photransSelectionBubble');
    const assistCheckbox = document.getElementById('photransAssistEnabled');
    if (!mainTextarea || !bubble) return;
    const targetTextareas = [mainTextarea, modalTextarea].filter(Boolean);
    if (assistCheckbox) {
        assistCheckbox.addEventListener('change', function () {
            if (!assistCheckbox.checked) {
                hidePhotransBubble();
            } else {
                schedulePhotransBubbleUpdate();
            }
        });
    }
    targetTextareas.forEach(textarea => {
        ['mouseup', 'keyup', 'touchend', 'focus', 'select', 'input', 'scroll'].forEach(eventName => {
            textarea.addEventListener(eventName, schedulePhotransBubbleUpdate);
        });
        textarea.addEventListener('blur', hidePhotransBubble);
    });
    document.addEventListener('selectionchange', function () {
        if (targetTextareas.includes(document.activeElement)) {
            schedulePhotransBubbleUpdate();
        } else {
            hidePhotransBubble();
        }
    });
    window.addEventListener('scroll', schedulePhotransBubbleUpdate, true);
    window.addEventListener('resize', schedulePhotransBubbleUpdate);
    document.addEventListener('mousedown', function (event) {
        if (event.target === bubble || targetTextareas.includes(event.target)) return;
        hidePhotransBubble();
    });
    document.addEventListener('focusin', function (event) {
        if (!targetTextareas.includes(event.target)) {
            hidePhotransBubble();
        }
    });
    window.addEventListener('blur', hidePhotransBubble);
    bubble.addEventListener('mousedown', function (event) {
        event.preventDefault();
    });
    bubble.addEventListener('click', applyPhotransToSelection);
}

let translatedEditorMode = 'normal';
let translatedEditorCardElement = null;
let syncingOriginalEditorToMain = false;
let syncingTranslatedEditorToMain = false;

function getLyricsEditorLineCount(text) {
    const value = text === undefined || text === null ? '' : String(text);
    return Math.max(1, value.split(/\r?\n/).length);
}

function trimTrailingBlankLines(text) {
    const value = text === undefined || text === null ? '' : String(text);
    const lines = value.split(/\r?\n/);
    while (lines.length > 0 && lines[lines.length - 1].trim() === '') {
        lines.pop();
    }
    return lines.join('\n');
}

function getOriginalLyricsLineCount() {
    const originalValue = document.getElementById('lyricsOriginal')?.value || '';
    return originalValue === '' ? 0 : originalValue.split(/\r?\n/).length;
}

function getLastNonEmptyTranslationPosition() {
    const textarea = document.getElementById('translatedEditorTextarea');
    if (!textarea) return 0;
    return textarea.value.replace(/\s+$/, '').length;
}

function ensureTextareaCaretVisible(textarea) {
    if (!textarea) return;
    const style = window.getComputedStyle(textarea);
    const lineHeight = parseFloat(style.lineHeight) || (parseFloat(style.fontSize) || 14) * 1.6;
    const paddingTop = parseFloat(style.paddingTop) || 0;
    const paddingBottom = parseFloat(style.paddingBottom) || 0;
    const cursor = typeof textarea.selectionStart === 'number' ? textarea.selectionStart : 0;
    const lineIndex = textarea.value.slice(0, cursor).split('\n').length - 1;
    const lineTop = paddingTop + lineIndex * lineHeight;
    const lineBottom = lineTop + lineHeight;
    const visibleHeight = textarea.clientHeight;
    if (visibleHeight <= 0) return;
    const visibleTop = textarea.scrollTop;
    const visibleBottom = visibleTop + visibleHeight;
    let targetScrollTop = textarea.scrollTop;
    if (lineTop < visibleTop + paddingTop) {
        targetScrollTop = lineTop - paddingTop;
    } else if (lineBottom > visibleBottom - paddingBottom) {
        targetScrollTop = lineBottom - visibleHeight + paddingBottom;
    }
    const maxScrollTop = Math.max(0, textarea.scrollHeight - textarea.clientHeight);
    targetScrollTop = Math.max(0, Math.min(targetScrollTop, maxScrollTop));
    if (Math.abs(targetScrollTop - textarea.scrollTop) > 0.5) {
        textarea.scrollTop = targetScrollTop;
    }
}

function ensureOriginalEditorCaretVisible() {
    const textarea = document.getElementById('originalEditorTextarea');
    const gutter = document.getElementById('originalEditorGutter');
    if (!textarea) return;
    ensureTextareaCaretVisible(textarea);
    syncEditorGutterScroll(textarea, gutter);
}

function ensureTranslatedEditorCaretVisible() {
    const textarea = document.getElementById('translatedEditorTextarea');
    if (!textarea) return;
    ensureTextareaCaretVisible(textarea);
    const gutter = document.getElementById('translatedEditorGutter');
    syncEditorGutterScroll(textarea, gutter);
    if (translatedEditorMode === 'compare') {
        syncComparePanesScroll();
    }
}

function renderEditorGutter(gutter, lineCount) {
    if (!gutter) return;
    const safeCount = Math.max(1, lineCount || 1);
    let numbers = '';
    for (let i = 1; i <= safeCount; i++) {
        numbers += (i === 1 ? '' : '\n') + i;
    }
    gutter.textContent = numbers;
}

function syncEditorGutterScroll(textarea, gutter) {
    if (!textarea || !gutter) return;
    gutter.scrollTop = textarea.scrollTop;
}

function isLyricsEditorOpen(modalId) {
    const modal = document.getElementById(modalId);
    return !!(modal && modal.style.display !== 'none');
}

function isAnyLyricsEditorOpen() {
    return isLyricsEditorOpen('lyricsOriginalEditorModal') || isLyricsEditorOpen('lyricsTranslatedEditorModal') || isLyricsEditorOpen('lyricsPhotransEditorModal');
}

function toggleLyricsEditorLineNumbers(editorKey, show) {
    const modalMap = {
        original: 'lyricsOriginalEditorModal',
        translated: 'lyricsTranslatedEditorModal',
        photrans: 'lyricsPhotransEditorModal'
    };
    const modalId = modalMap[editorKey];
    const modal = modalId ? document.getElementById(modalId) : null;
    if (!modal) return;
    const content = modal.querySelector('.lyrics-fullscreen-content');
    if (content) content.classList.toggle('hide-line-numbers', !show);
    const checkbox = document.getElementById(`${editorKey}EditorLineNumbers`);
    if (checkbox && checkbox.checked !== !!show) checkbox.checked = !!show;
    if (show) {
        if (editorKey === 'original') updateOriginalEditorView();
        else if (editorKey === 'translated') updateTranslatedEditorView();
        else if (editorKey === 'photrans') updatePhotransEditorView();
    }
}

function resetLyricsEditorLineNumberToggles() {
    ['original', 'translated', 'photrans'].forEach(editorKey => {
        const checkbox = document.getElementById(`${editorKey}EditorLineNumbers`);
        if (checkbox) checkbox.checked = true;
        const modalMap = {
            original: 'lyricsOriginalEditorModal',
            translated: 'lyricsTranslatedEditorModal',
            photrans: 'lyricsPhotransEditorModal'
        };
        const modal = document.getElementById(modalMap[editorKey]);
        const content = modal ? modal.querySelector('.lyrics-fullscreen-content') : null;
        if (content) content.classList.remove('hide-line-numbers');
    });
}

function updateOriginalEditorView() {
    const textarea = document.getElementById('originalEditorTextarea');
    const gutter = document.getElementById('originalEditorGutter');
    if (!textarea) return;
    renderEditorGutter(gutter, getLyricsEditorLineCount(textarea.value));
    syncEditorGutterScroll(textarea, gutter);
}

function syncOriginalEditorToMain() {
    const textarea = document.getElementById('originalEditorTextarea');
    const main = document.getElementById('lyricsOriginal');
    if (!textarea || !main) return;
    if (main.value !== textarea.value) {
        syncingOriginalEditorToMain = true;
        try {
            main.value = textarea.value;
            main.dispatchEvent(new Event('input', { bubbles: true }));
        } finally {
            syncingOriginalEditorToMain = false;
        }
    }
}

function openLyricsOriginalEditor() {
    const main = document.getElementById('lyricsOriginal');
    const modal = document.getElementById('lyricsOriginalEditorModal');
    const textarea = document.getElementById('originalEditorTextarea');
    if (!main || !modal || !textarea) return;
    const mainStart = typeof main.selectionStart === 'number' ? main.selectionStart : main.value.length;
    const mainEnd = typeof main.selectionEnd === 'number' ? main.selectionEnd : mainStart;
    textarea.value = main.value;
    const furiganaMain = document.getElementById('useFurigana');
    const assistMain = document.getElementById('photransAssistEnabled');
    const furiganaModal = document.getElementById('fullscreenOriginalFurigana');
    const assistModal = document.getElementById('fullscreenOriginalPhotransAssist');
    if (furiganaModal) furiganaModal.checked = !!(furiganaMain && furiganaMain.checked);
    if (assistModal) assistModal.checked = !!(assistMain && assistMain.checked);
    modal.style.display = 'flex';
    document.body.classList.add('lyrics-editor-open');
    updateOriginalEditorView();
    window.requestAnimationFrame(function () {
        textarea.focus();
        const maxPos = textarea.value.length;
        textarea.setSelectionRange(Math.min(mainStart, maxPos), Math.min(mainEnd, maxPos));
        updateOriginalEditorView();
        ensureOriginalEditorCaretVisible();
    });
}

function closeLyricsOriginalEditor() {
    const modal = document.getElementById('lyricsOriginalEditorModal');
    if (!modal) return;
    const editor = document.getElementById('originalEditorTextarea');
    if (editor) {
        const trimmed = trimTrailingBlankLines(editor.value);
        if (editor.value !== trimmed) {
            editor.value = trimmed;
        }
    }
    syncOriginalEditorToMain();
    modal.style.display = 'none';
    if (!isAnyLyricsEditorOpen()) {
        document.body.classList.remove('lyrics-editor-open');
    }
    const main = document.getElementById('lyricsOriginal');
    if (main) main.focus();
    triggerLyricsEditorAutoSave();
}

function triggerLyricsEditorAutoSave() {
    const autoSaveCheckbox = document.getElementById('autoSaveEnabled');
    if (autoSaveCheckbox && autoSaveCheckbox.checked) {
        saveFormData();
    }
}

function getTranslationEditorState() {
    const originalValue = document.getElementById('lyricsOriginal')?.value || '';
    const originalLines = originalValue === '' ? [] : originalValue.split(/\r?\n/);
    const textarea = document.getElementById('translatedEditorTextarea');
    const translatedValue = textarea ? textarea.value : '';
    const translatedLineCount = getLyricsEditorLineCount(translatedValue);
    return {
        originalLines,
        translatedLineCount,
        totalLines: Math.max(originalLines.length, translatedLineCount, 1)
    };
}

function getTranslatedEditorActiveLineIndex() {
    const textarea = document.getElementById('translatedEditorTextarea');
    if (!textarea) return 0;
    const cursor = typeof textarea.selectionStart === 'number' ? textarea.selectionStart : 0;
    return textarea.value.slice(0, cursor).split(/\r?\n/).length - 1;
}

function updateCompareOriginalHighlight() {
    const originalLinesEl = document.getElementById('compareOriginalLines');
    if (!originalLinesEl) return;
    originalLinesEl.querySelectorAll('.lyrics-compare-original-line.active-line').forEach(el => {
        el.classList.remove('active-line');
    });
    if (translatedEditorMode !== 'compare') return;
    const originalValue = document.getElementById('lyricsOriginal')?.value || '';
    if (!originalValue) return;
    const originalLineCount = originalValue.split(/\r?\n/).length;
    const activeIndex = getTranslatedEditorActiveLineIndex();
    if (activeIndex < 0 || activeIndex >= originalLineCount) return;
    const targetLine = originalLinesEl.querySelector(`.lyrics-compare-original-line[data-line-index="${activeIndex}"]`);
    if (targetLine) targetLine.classList.add('active-line');
}

function renderCompareOriginalLines() {
    const originalGutter = document.getElementById('compareOriginalGutter');
    const originalLinesEl = document.getElementById('compareOriginalLines');
    if (!originalGutter || !originalLinesEl) return;
    const previousScrollTop = originalLinesEl.scrollTop;
    const state = getTranslationEditorState();
    renderEditorGutter(originalGutter, state.totalLines);
    originalLinesEl.textContent = '';
    for (let i = 0; i < state.totalLines; i++) {
        const line = document.createElement('div');
        line.className = 'lyrics-compare-original-line';
        line.dataset.lineIndex = String(i);
        line.textContent = state.originalLines[i] !== undefined ? state.originalLines[i] : '';
        line.addEventListener('click', function () {
            selectCompareOriginalLine(i);
        });
        originalLinesEl.appendChild(line);
    }
    originalLinesEl.scrollTop = previousScrollTop;
    updateCompareOriginalHighlight();
}

function syncComparePanesScroll() {
    const textarea = document.getElementById('translatedEditorTextarea');
    if (!textarea) return;
    const originalGutter = document.getElementById('compareOriginalGutter');
    const originalLinesEl = document.getElementById('compareOriginalLines');
    if (originalLinesEl) {
        const leftMax = Math.max(0, originalLinesEl.scrollHeight - originalLinesEl.clientHeight);
        const rightMax = Math.max(0, textarea.scrollHeight - textarea.clientHeight);
        const targetLeft = Math.min(textarea.scrollTop, leftMax);
        const rightAtBottom = rightMax > 0 && textarea.scrollTop >= rightMax - 1;
        if (Math.abs(originalLinesEl.scrollTop - targetLeft) > 1 && !(rightAtBottom && originalLinesEl.scrollTop > targetLeft)) {
            originalLinesEl.scrollTop = targetLeft;
        }
        if (originalGutter) originalGutter.scrollTop = originalLinesEl.scrollTop;
    } else if (originalGutter) {
        originalGutter.scrollTop = textarea.scrollTop;
    }
}

function syncCompareScrollFromOriginal() {
    const originalLinesEl = document.getElementById('compareOriginalLines');
    const originalGutter = document.getElementById('compareOriginalGutter');
    const textarea = document.getElementById('translatedEditorTextarea');
    if (!originalLinesEl) return;
    if (originalGutter && Math.abs(originalGutter.scrollTop - originalLinesEl.scrollTop) > 1) {
        originalGutter.scrollTop = originalLinesEl.scrollTop;
    }
    if (!textarea) return;
    const rightMax = Math.max(0, textarea.scrollHeight - textarea.clientHeight);
    const target = Math.min(originalLinesEl.scrollTop, rightMax);
    if (Math.abs(textarea.scrollTop - target) > 1) {
        textarea.scrollTop = target;
    }
    const translatedGutter = document.getElementById('translatedEditorGutter');
    if (translatedGutter) translatedGutter.scrollTop = textarea.scrollTop;
}

function ensureTranslatedCompareLines() {
    const textarea = document.getElementById('translatedEditorTextarea');
    const originalLineCount = getOriginalLyricsLineCount();
    if (!textarea || originalLineCount <= 0) return false;
    const currentLineCount = getLyricsEditorLineCount(textarea.value);
    if (currentLineCount >= originalLineCount) return false;
    textarea.value += '\n'.repeat(originalLineCount - currentLineCount);
    syncTranslatedEditorToMain();
    return true;
}

function selectCompareOriginalLine(lineIndex) {
    if (translatedEditorMode !== 'compare') return;
    const textarea = document.getElementById('translatedEditorTextarea');
    if (!textarea) return;
    const padded = ensureTranslatedCompareLines();
    if (padded) {
        updateTranslatedEditorView();
        syncComparePanesScroll();
    }
    let position = 0;
    for (let i = 0; i < lineIndex; i++) {
        const nextBreak = textarea.value.indexOf('\n', position);
        if (nextBreak < 0) {
            position = textarea.value.length;
            break;
        }
        position = nextBreak + 1;
    }
    textarea.focus();
    textarea.setSelectionRange(position, position);
    ensureTranslatedEditorCaretVisible();
    updateCompareOriginalHighlight();
}

function updateTranslatedEditorView() {
    const textarea = document.getElementById('translatedEditorTextarea');
    const gutter = document.getElementById('translatedEditorGutter');
    if (!textarea) return;
    renderEditorGutter(gutter, getLyricsEditorLineCount(textarea.value));
    syncEditorGutterScroll(textarea, gutter);
    if (translatedEditorMode === 'compare') {
        renderCompareOriginalLines();
        syncComparePanesScroll();
    }
}

function syncTranslatedEditorToMain() {
    const textarea = document.getElementById('translatedEditorTextarea');
    if (!textarea) return;
    if (translatedEditorCardElement) {
        const card = translatedEditorCardElement;
        if ((card._lyricsContent || '') !== textarea.value) {
            card._lyricsContent = textarea.value;
            updateLyricsMultiCardLineCount(card);
            const cards = getLyricsMultiCards();
            const isFirstCard = cards.length > 0 && cards[0] === card;
            if (isFirstCard) {
                const main = document.getElementById('lyricsTranslated');
                if (main && main.value !== textarea.value) {
                    syncingTranslatedEditorToMain = true;
                    try {
                        main.value = textarea.value;
                        main.dispatchEvent(new Event('input', { bubbles: true }));
                    } finally {
                        syncingTranslatedEditorToMain = false;
                    }
                } else {
                    updateLyricsLineCount();
                }
            } else {
                updateLyricsLineCount();
            }
        }
        return;
    }
    const main = document.getElementById('lyricsTranslated');
    if (!main) return;
    if (main.value !== textarea.value) {
        syncingTranslatedEditorToMain = true;
        try {
            main.value = textarea.value;
            main.dispatchEvent(new Event('input', { bubbles: true }));
        } finally {
            syncingTranslatedEditorToMain = false;
        }
    }
}

function onTranslatedEditorInput() {
    syncTranslatedEditorToMain();
    updateTranslatedEditorView();
    ensureTranslatedEditorCaretVisible();
    updateCompareOriginalHighlight();
}

function updateTranslatedEditorCursorLine() {
    if (translatedEditorMode !== 'compare') return;
    ensureTranslatedEditorCaretVisible();
    updateCompareOriginalHighlight();
}

function moveTranslatedCaretToNextLineEnd() {
    const textarea = document.getElementById('translatedEditorTextarea');
    if (!textarea) return;
    const position = typeof textarea.selectionEnd === 'number' ? textarea.selectionEnd : 0;
    const currentBreak = textarea.value.indexOf('\n', position);
    let target;
    if (currentBreak >= 0) {
        const nextLineStart = currentBreak + 1;
        const nextBreak = textarea.value.indexOf('\n', nextLineStart);
        target = nextBreak >= 0 ? nextBreak : textarea.value.length;
    } else {
        target = textarea.value.length;
    }
    textarea.setSelectionRange(target, target);
    ensureTranslatedEditorCaretVisible();
    updateCompareOriginalHighlight();
}

function moveTranslatedCaretToPreviousLineEnd() {
    const textarea = document.getElementById('translatedEditorTextarea');
    if (!textarea) return false;
    const start = textarea.selectionStart;
    if (start === null || start <= 0 || start !== textarea.selectionEnd) return false;
    if (textarea.value[start - 1] !== '\n') return false;
    const currentLineIsEmpty = start === textarea.value.length || textarea.value[start] === '\n';
    if (!currentLineIsEmpty) return false;
    textarea.setSelectionRange(start - 1, start - 1);
    ensureTranslatedEditorCaretVisible();
    updateCompareOriginalHighlight();
    return true;
}

function replaceTranslatedSelectionKeepingLines(insertText) {
    const textarea = document.getElementById('translatedEditorTextarea');
    if (!textarea) return false;
    const start = Math.min(textarea.selectionStart, textarea.selectionEnd);
    const end = Math.max(textarea.selectionStart, textarea.selectionEnd);
    if (start === end) return false;
    const selected = textarea.value.slice(start, end);
    const preservedNewlines = selected.replace(/[^\n]/g, '');
    const sanitizedInsert = String(insertText === undefined || insertText === null ? '' : insertText).replace(/\r\n?|\n/g, ' ');
    const replacement = sanitizedInsert + preservedNewlines;
    textarea.focus();
    textarea.setSelectionRange(start, end);
    let inserted = false;
    try {
        inserted = document.execCommand('insertText', false, replacement);
    } catch (e) {
        inserted = false;
    }
    if (!inserted) {
        textarea.setRangeText(replacement, start, end, 'end');
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const cursor = start + sanitizedInsert.length;
    textarea.setSelectionRange(cursor, cursor);
    ensureTranslatedEditorCaretVisible();
    updateCompareOriginalHighlight();
    return true;
}

function handleTranslatedEditorKeyDown(event) {
    if (translatedEditorMode !== 'compare' || event.isComposing) return;
    const textarea = event.currentTarget;
    if (!textarea) return;
    if (event.key === 'Enter') {
        event.preventDefault();
        moveTranslatedCaretToNextLineEnd();
        return;
    }
    if (event.key !== 'Backspace' && event.key !== 'Delete') return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    if (start === null || end === null) return;
    if (end > start) {
        const selected = textarea.value.slice(start, end);
        if (selected.includes('\n')) {
            event.preventDefault();
            replaceTranslatedSelectionKeepingLines('');
        }
        return;
    }
    if (event.key === 'Backspace') {
        if (start > 0 && textarea.value[start - 1] === '\n') {
            event.preventDefault();
            moveTranslatedCaretToPreviousLineEnd();
        }
    } else if (event.key === 'Delete') {
        if (start < textarea.value.length && textarea.value[start] === '\n') {
            event.preventDefault();
        }
    }
}

function handleTranslatedEditorBeforeInput(event) {
    if (translatedEditorMode !== 'compare') return;
    const textarea = event.currentTarget;
    if (!textarea) return;
    const inputType = event.inputType || '';
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    if (start === null || end === null) return;
    const hasSelection = end > start;
    const selected = hasSelection ? textarea.value.slice(start, end) : '';
    if (inputType === 'insertLineBreak' || inputType === 'insertParagraph') {
        event.preventDefault();
        moveTranslatedCaretToNextLineEnd();
        return;
    }
    if (inputType.indexOf('delete') === 0) {
        if (hasSelection) {
            if (selected.includes('\n')) {
                event.preventDefault();
                replaceTranslatedSelectionKeepingLines('');
            }
            return;
        }
        if (inputType.indexOf('Backward') !== -1) {
            if (start > 0 && textarea.value[start - 1] === '\n') {
                event.preventDefault();
                moveTranslatedCaretToPreviousLineEnd();
            }
        } else if (inputType.indexOf('Forward') !== -1) {
            if (start < textarea.value.length && textarea.value[start] === '\n') {
                event.preventDefault();
            }
        }
        return;
    }
    if (inputType.indexOf('insert') === 0) {
        if (hasSelection && selected.includes('\n')) {
            event.preventDefault();
            replaceTranslatedSelectionKeepingLines(event.data || '');
            return;
        }
        if (typeof event.data === 'string' && /[\r\n]/.test(event.data)) {
            event.preventDefault();
            const sanitized = event.data.replace(/\r\n?|\n/g, ' ');
            textarea.setRangeText(sanitized, start, end, 'end');
            const cursor = start + sanitized.length;
            textarea.setSelectionRange(cursor, cursor);
            textarea.dispatchEvent(new Event('input', { bubbles: true }));
        }
    }
}

function handleTranslatedPaste(event) {
    if (translatedEditorMode !== 'compare') return;
    const textarea = event.currentTarget;
    if (!textarea) return;
    const clipboardData = event.clipboardData || window.clipboardData;
    const rawText = clipboardData ? (clipboardData.getData('text/plain') || '') : '';
    if (!rawText) return;
    event.preventDefault();
    const sanitized = rawText.replace(/\r\n?|\n/g, ' ');
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = end > start ? textarea.value.slice(start, end) : '';
    if (end > start && selected.includes('\n')) {
        replaceTranslatedSelectionKeepingLines(sanitized);
        return;
    }
    textarea.focus();
    textarea.setSelectionRange(start, end);
    let inserted = false;
    try {
        inserted = document.execCommand('insertText', false, sanitized);
    } catch (e) {
        inserted = false;
    }
    if (!inserted) {
        textarea.setRangeText(sanitized, start, end, 'end');
        const cursor = start + sanitized.length;
        textarea.setSelectionRange(cursor, cursor);
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
    }
    updateCompareOriginalHighlight();
}

function handleTranslatedCut(event) {
    if (translatedEditorMode !== 'compare') return;
    const textarea = event.currentTarget;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    if (start === null || end === null || end <= start) return;
    const selected = textarea.value.slice(start, end);
    if (!selected.includes('\n')) return;
    if (event.clipboardData) {
        event.clipboardData.setData('text/plain', selected);
    }
    event.preventDefault();
    replaceTranslatedSelectionKeepingLines('');
}

function setTranslatedEditorMode(mode) {
    const previousMode = translatedEditorMode;
    translatedEditorMode = mode === 'compare' ? 'compare' : 'normal';
    const layout = document.getElementById('translatedEditorLayout');
    const originalPane = document.getElementById('translatedCompareOriginalPane');
    const paneTitle = document.getElementById('translatedPaneTitle');
    const normalBtn = document.getElementById('translatedEditorNormalModeBtn');
    const compareBtn = document.getElementById('translatedEditorCompareModeBtn');
    const textarea = document.getElementById('translatedEditorTextarea');
    const isCompare = translatedEditorMode === 'compare';
    if (layout) layout.classList.toggle('compare-mode', isCompare);
    if (originalPane) originalPane.style.display = isCompare ? 'flex' : 'none';
    if (paneTitle) paneTitle.style.display = isCompare ? 'block' : 'none';
    if (normalBtn) {
        normalBtn.classList.toggle('active', !isCompare);
        normalBtn.setAttribute('aria-pressed', String(!isCompare));
    }
    if (compareBtn) {
        compareBtn.classList.toggle('active', isCompare);
        compareBtn.setAttribute('aria-pressed', String(isCompare));
    }
    if (isCompare) {
        ensureTranslatedCompareLines();
    } else {
        if (previousMode === 'compare' && textarea) {
            const trimmed = trimTrailingBlankLines(textarea.value);
            if (textarea.value !== trimmed) {
                const oldStart = typeof textarea.selectionStart === 'number' ? textarea.selectionStart : 0;
                const oldEnd = typeof textarea.selectionEnd === 'number' ? textarea.selectionEnd : oldStart;
                textarea.value = trimmed;
                const maxPos = trimmed.length;
                textarea.setSelectionRange(Math.min(oldStart, maxPos), Math.min(oldEnd, maxPos));
                syncTranslatedEditorToMain();
            }
        }
    }
    updateTranslatedEditorView();
    updateCompareOriginalHighlight();
    if (textarea) {
        textarea.focus();
        ensureTranslatedEditorCaretVisible();
    }
}

function onTranslatedEditorNameInput() {
    const nameField = document.getElementById('translatedEditorNameInput');
    const card = translatedEditorCardElement;
    if (!nameField || !card) return;
    const cardNameInput = card.querySelector('[data-field="name"]');
    if (!cardNameInput) return;
    if (cardNameInput.value !== nameField.value) {
        cardNameInput.value = nameField.value;
        cardNameInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
}

function openLyricsTranslatedEditor(cardElement = null) {
    const main = document.getElementById('lyricsTranslated');
    const modal = document.getElementById('lyricsTranslatedEditorModal');
    const textarea = document.getElementById('translatedEditorTextarea');
    if (!main || !modal || !textarea) return;
    const targetCard = cardElement && cardElement.classList && cardElement.classList.contains('lyrics-multi-item')
        ? cardElement
        : null;
    const mainStart = typeof main.selectionStart === 'number' ? main.selectionStart : main.value.length;
    const mainEnd = typeof main.selectionEnd === 'number' ? main.selectionEnd : mainStart;
    const originalValue = document.getElementById('lyricsOriginal')?.value || '';
    const openInCompare = originalValue.trim() !== '';
    translatedEditorCardElement = targetCard;
    const title = document.getElementById('lyricsTranslatedEditorTitle');
    const nameField = document.getElementById('translatedEditorNameInput');
    if (title) title.textContent = targetCard ? '全屏编辑 -' : '全屏编辑 - 歌词译文';
    if (nameField) {
        if (targetCard) {
            const cardNameInput = targetCard.querySelector('[data-field="name"]');
            nameField.value = cardNameInput ? cardNameInput.value : '';
            nameField.style.display = '';
        } else {
            nameField.value = '';
            nameField.style.display = 'none';
        }
    }
    textarea.value = targetCard ? (targetCard._lyricsContent || '') : main.value;
    modal.style.display = 'flex';
    document.body.classList.add('lyrics-editor-open');
    setTranslatedEditorMode(openInCompare ? 'compare' : 'normal');
    window.requestAnimationFrame(function () {
        textarea.focus();
        if (openInCompare) {
            const lastNonEmptyPos = getLastNonEmptyTranslationPosition();
            textarea.setSelectionRange(lastNonEmptyPos, lastNonEmptyPos);
        } else if (targetCard) {
            textarea.setSelectionRange(0, 0);
        } else {
            const maxPos = textarea.value.length;
            textarea.setSelectionRange(Math.min(mainStart, maxPos), Math.min(mainEnd, maxPos));
        }
        updateTranslatedEditorView();
        ensureTranslatedEditorCaretVisible();
        updateCompareOriginalHighlight();
    });
}

function closeLyricsTranslatedEditor() {
    const modal = document.getElementById('lyricsTranslatedEditorModal');
    if (!modal) return;
    const editor = document.getElementById('translatedEditorTextarea');
    if (editor) {
        const trimmed = trimTrailingBlankLines(editor.value);
        if (editor.value !== trimmed) {
            editor.value = trimmed;
        }
    }
    syncTranslatedEditorToMain();
    const targetCard = translatedEditorCardElement;
    translatedEditorCardElement = null;
    const title = document.getElementById('lyricsTranslatedEditorTitle');
    const nameField = document.getElementById('translatedEditorNameInput');
    if (title) title.textContent = '全屏编辑 - 歌词译文';
    if (nameField) {
        nameField.value = '';
        nameField.style.display = 'none';
    }
    translatedEditorMode = 'normal';
    modal.style.display = 'none';
    if (!isAnyLyricsEditorOpen()) {
        document.body.classList.remove('lyrics-editor-open');
    }
    if (targetCard && targetCard.isConnected) {
        const editBtn = targetCard.querySelector('.lyrics-multi-edit-btn');
        if (editBtn) editBtn.focus();
    } else {
        const main = document.getElementById('lyricsTranslated');
        if (main) main.focus();
    }
    triggerLyricsEditorAutoSave();
}

let photransEditorMode = 'normal';
let syncingPhotransEditorToMain = false;

function getLastNonEmptyPhotransPosition() {
    const textarea = document.getElementById('photransEditorTextarea');
    if (!textarea) return 0;
    return textarea.value.replace(/\s+$/, '').length;
}

function ensurePhotransEditorCaretVisible() {
    const textarea = document.getElementById('photransEditorTextarea');
    if (!textarea) return;
    ensureTextareaCaretVisible(textarea);
    const gutter = document.getElementById('photransEditorGutter');
    syncEditorGutterScroll(textarea, gutter);
    if (photransEditorMode === 'compare') {
        syncPhotransComparePanesScroll();
    }
}

function getPhotransEditorState() {
    const originalValue = document.getElementById('lyricsOriginal')?.value || '';
    const originalLines = originalValue === '' ? [] : originalValue.split(/\r?\n/);
    const textarea = document.getElementById('photransEditorTextarea');
    const photransValue = textarea ? textarea.value : '';
    const photransLineCount = getLyricsEditorLineCount(photransValue);
    return {
        originalLines,
        photransLineCount,
        totalLines: Math.max(originalLines.length, photransLineCount, 1)
    };
}

function getPhotransEditorActiveLineIndex() {
    const textarea = document.getElementById('photransEditorTextarea');
    if (!textarea) return 0;
    const cursor = typeof textarea.selectionStart === 'number' ? textarea.selectionStart : 0;
    return textarea.value.slice(0, cursor).split(/\r?\n/).length - 1;
}

function updatePhotransCompareOriginalHighlight() {
    const originalLinesEl = document.getElementById('photransCompareOriginalLines');
    if (!originalLinesEl) return;
    originalLinesEl.querySelectorAll('.lyrics-compare-original-line.active-line').forEach(el => {
        el.classList.remove('active-line');
    });
    if (photransEditorMode !== 'compare') return;
    const originalValue = document.getElementById('lyricsOriginal')?.value || '';
    if (!originalValue) return;
    const originalLineCount = originalValue.split(/\r?\n/).length;
    const activeIndex = getPhotransEditorActiveLineIndex();
    if (activeIndex < 0 || activeIndex >= originalLineCount) return;
    const targetLine = originalLinesEl.querySelector(`.lyrics-compare-original-line[data-line-index="${activeIndex}"]`);
    if (targetLine) targetLine.classList.add('active-line');
}

function renderPhotransCompareOriginalLines() {
    const originalGutter = document.getElementById('photransCompareOriginalGutter');
    const originalLinesEl = document.getElementById('photransCompareOriginalLines');
    if (!originalGutter || !originalLinesEl) return;
    const previousScrollTop = originalLinesEl.scrollTop;
    const state = getPhotransEditorState();
    renderEditorGutter(originalGutter, state.totalLines);
    originalLinesEl.textContent = '';
    for (let i = 0; i < state.totalLines; i++) {
        const line = document.createElement('div');
        line.className = 'lyrics-compare-original-line';
        line.dataset.lineIndex = String(i);
        line.textContent = state.originalLines[i] !== undefined ? state.originalLines[i] : '';
        line.addEventListener('click', function () {
            selectPhotransCompareOriginalLine(i);
        });
        originalLinesEl.appendChild(line);
    }
    originalLinesEl.scrollTop = previousScrollTop;
    updatePhotransCompareOriginalHighlight();
}

function syncPhotransComparePanesScroll() {
    const textarea = document.getElementById('photransEditorTextarea');
    if (!textarea) return;
    const originalGutter = document.getElementById('photransCompareOriginalGutter');
    const originalLinesEl = document.getElementById('photransCompareOriginalLines');
    if (originalLinesEl) {
        const leftMax = Math.max(0, originalLinesEl.scrollHeight - originalLinesEl.clientHeight);
        const rightMax = Math.max(0, textarea.scrollHeight - textarea.clientHeight);
        const targetLeft = Math.min(textarea.scrollTop, leftMax);
        const rightAtBottom = rightMax > 0 && textarea.scrollTop >= rightMax - 1;
        if (Math.abs(originalLinesEl.scrollTop - targetLeft) > 1 && !(rightAtBottom && originalLinesEl.scrollTop > targetLeft)) {
            originalLinesEl.scrollTop = targetLeft;
        }
        if (originalGutter) originalGutter.scrollTop = originalLinesEl.scrollTop;
    } else if (originalGutter) {
        originalGutter.scrollTop = textarea.scrollTop;
    }
}

function syncPhotransCompareScrollFromOriginal() {
    const originalLinesEl = document.getElementById('photransCompareOriginalLines');
    const originalGutter = document.getElementById('photransCompareOriginalGutter');
    const textarea = document.getElementById('photransEditorTextarea');
    if (!originalLinesEl) return;
    if (originalGutter && Math.abs(originalGutter.scrollTop - originalLinesEl.scrollTop) > 1) {
        originalGutter.scrollTop = originalLinesEl.scrollTop;
    }
    if (!textarea) return;
    const rightMax = Math.max(0, textarea.scrollHeight - textarea.clientHeight);
    const target = Math.min(originalLinesEl.scrollTop, rightMax);
    if (Math.abs(textarea.scrollTop - target) > 1) {
        textarea.scrollTop = target;
    }
    const photransGutter = document.getElementById('photransEditorGutter');
    if (photransGutter) photransGutter.scrollTop = textarea.scrollTop;
}

function ensurePhotransCompareLines() {
    const textarea = document.getElementById('photransEditorTextarea');
    const originalLineCount = getOriginalLyricsLineCount();
    if (!textarea || originalLineCount <= 0) return false;
    const currentLineCount = getLyricsEditorLineCount(textarea.value);
    if (currentLineCount >= originalLineCount) return false;
    textarea.value += '\n'.repeat(originalLineCount - currentLineCount);
    syncPhotransEditorToMain();
    return true;
}

function selectPhotransCompareOriginalLine(lineIndex) {
    if (photransEditorMode !== 'compare') return;
    const textarea = document.getElementById('photransEditorTextarea');
    if (!textarea) return;
    const padded = ensurePhotransCompareLines();
    if (padded) {
        updatePhotransEditorView();
        syncPhotransComparePanesScroll();
    }
    let position = 0;
    for (let i = 0; i < lineIndex; i++) {
        const nextBreak = textarea.value.indexOf('\n', position);
        if (nextBreak < 0) {
            position = textarea.value.length;
            break;
        }
        position = nextBreak + 1;
    }
    textarea.focus();
    textarea.setSelectionRange(position, position);
    ensurePhotransEditorCaretVisible();
    updatePhotransCompareOriginalHighlight();
}

function updatePhotransEditorView() {
    const textarea = document.getElementById('photransEditorTextarea');
    const gutter = document.getElementById('photransEditorGutter');
    if (!textarea) return;
    renderEditorGutter(gutter, getLyricsEditorLineCount(textarea.value));
    syncEditorGutterScroll(textarea, gutter);
    if (photransEditorMode === 'compare') {
        renderPhotransCompareOriginalLines();
        syncPhotransComparePanesScroll();
    }
}

function syncPhotransEditorToMain() {
    const textarea = document.getElementById('photransEditorTextarea');
    const main = document.getElementById('lyricsPhotrans');
    if (!textarea || !main) return;
    if (main.value !== textarea.value) {
        syncingPhotransEditorToMain = true;
        try {
            main.value = textarea.value;
            main.dispatchEvent(new Event('input', { bubbles: true }));
        } finally {
            syncingPhotransEditorToMain = false;
        }
    }
}

function onPhotransEditorInput() {
    syncPhotransEditorToMain();
    updatePhotransEditorView();
    ensurePhotransEditorCaretVisible();
    updatePhotransCompareOriginalHighlight();
}

function updatePhotransEditorCursorLine() {
    if (photransEditorMode !== 'compare') return;
    ensurePhotransEditorCaretVisible();
    updatePhotransCompareOriginalHighlight();
}

function movePhotransCaretToNextLineEnd() {
    const textarea = document.getElementById('photransEditorTextarea');
    if (!textarea) return;
    const position = typeof textarea.selectionEnd === 'number' ? textarea.selectionEnd : 0;
    const currentBreak = textarea.value.indexOf('\n', position);
    let target;
    if (currentBreak >= 0) {
        const nextLineStart = currentBreak + 1;
        const nextBreak = textarea.value.indexOf('\n', nextLineStart);
        target = nextBreak >= 0 ? nextBreak : textarea.value.length;
    } else {
        target = textarea.value.length;
    }
    textarea.setSelectionRange(target, target);
    ensurePhotransEditorCaretVisible();
    updatePhotransCompareOriginalHighlight();
}

function movePhotransCaretToPreviousLineEnd() {
    const textarea = document.getElementById('photransEditorTextarea');
    if (!textarea) return false;
    const start = textarea.selectionStart;
    if (start === null || start <= 0 || start !== textarea.selectionEnd) return false;
    if (textarea.value[start - 1] !== '\n') return false;
    const currentLineIsEmpty = start === textarea.value.length || textarea.value[start] === '\n';
    if (!currentLineIsEmpty) return false;
    textarea.setSelectionRange(start - 1, start - 1);
    ensurePhotransEditorCaretVisible();
    updatePhotransCompareOriginalHighlight();
    return true;
}

function replacePhotransSelectionKeepingLines(insertText) {
    const textarea = document.getElementById('photransEditorTextarea');
    if (!textarea) return false;
    const start = Math.min(textarea.selectionStart, textarea.selectionEnd);
    const end = Math.max(textarea.selectionStart, textarea.selectionEnd);
    if (start === end) return false;
    const selected = textarea.value.slice(start, end);
    const preservedNewlines = selected.replace(/[^\n]/g, '');
    const sanitizedInsert = String(insertText === undefined || insertText === null ? '' : insertText).replace(/\r\n?|\n/g, ' ');
    const replacement = sanitizedInsert + preservedNewlines;
    textarea.focus();
    textarea.setSelectionRange(start, end);
    let inserted = false;
    try {
        inserted = document.execCommand('insertText', false, replacement);
    } catch (e) {
        inserted = false;
    }
    if (!inserted) {
        textarea.setRangeText(replacement, start, end, 'end');
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const cursor = start + sanitizedInsert.length;
    textarea.setSelectionRange(cursor, cursor);
    ensurePhotransEditorCaretVisible();
    updatePhotransCompareOriginalHighlight();
    return true;
}

function handlePhotransEditorKeyDown(event) {
    if (photransEditorMode !== 'compare' || event.isComposing) return;
    const textarea = event.currentTarget;
    if (!textarea) return;
    if (event.key === 'Enter') {
        event.preventDefault();
        movePhotransCaretToNextLineEnd();
        return;
    }
    if (event.key !== 'Backspace' && event.key !== 'Delete') return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    if (start === null || end === null) return;
    if (end > start) {
        const selected = textarea.value.slice(start, end);
        if (selected.includes('\n')) {
            event.preventDefault();
            replacePhotransSelectionKeepingLines('');
        }
        return;
    }
    if (event.key === 'Backspace') {
        if (start > 0 && textarea.value[start - 1] === '\n') {
            event.preventDefault();
            movePhotransCaretToPreviousLineEnd();
        }
    } else if (event.key === 'Delete') {
        if (start < textarea.value.length && textarea.value[start] === '\n') {
            event.preventDefault();
        }
    }
}

function handlePhotransEditorBeforeInput(event) {
    if (photransEditorMode !== 'compare') return;
    const textarea = event.currentTarget;
    if (!textarea) return;
    const inputType = event.inputType || '';
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    if (start === null || end === null) return;
    const hasSelection = end > start;
    const selected = hasSelection ? textarea.value.slice(start, end) : '';
    if (inputType === 'insertLineBreak' || inputType === 'insertParagraph') {
        event.preventDefault();
        movePhotransCaretToNextLineEnd();
        return;
    }
    if (inputType.indexOf('delete') === 0) {
        if (hasSelection) {
            if (selected.includes('\n')) {
                event.preventDefault();
                replacePhotransSelectionKeepingLines('');
            }
            return;
        }
        if (inputType.indexOf('Backward') !== -1) {
            if (start > 0 && textarea.value[start - 1] === '\n') {
                event.preventDefault();
                movePhotransCaretToPreviousLineEnd();
            }
        } else if (inputType.indexOf('Forward') !== -1) {
            if (start < textarea.value.length && textarea.value[start] === '\n') {
                event.preventDefault();
            }
        }
        return;
    }
    if (inputType.indexOf('insert') === 0) {
        if (hasSelection && selected.includes('\n')) {
            event.preventDefault();
            replacePhotransSelectionKeepingLines(event.data || '');
            return;
        }
        if (typeof event.data === 'string' && /[\r\n]/.test(event.data)) {
            event.preventDefault();
            const sanitized = event.data.replace(/\r\n?|\n/g, ' ');
            textarea.setRangeText(sanitized, start, end, 'end');
            const cursor = start + sanitized.length;
            textarea.setSelectionRange(cursor, cursor);
            textarea.dispatchEvent(new Event('input', { bubbles: true }));
        }
    }
}

function handlePhotransPaste(event) {
    if (photransEditorMode !== 'compare') return;
    const textarea = event.currentTarget;
    if (!textarea) return;
    const clipboardData = event.clipboardData || window.clipboardData;
    const rawText = clipboardData ? (clipboardData.getData('text/plain') || '') : '';
    if (!rawText) return;
    event.preventDefault();
    const sanitized = rawText.replace(/\r\n?|\n/g, ' ');
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = end > start ? textarea.value.slice(start, end) : '';
    if (end > start && selected.includes('\n')) {
        replacePhotransSelectionKeepingLines(sanitized);
        return;
    }
    textarea.focus();
    textarea.setSelectionRange(start, end);
    let inserted = false;
    try {
        inserted = document.execCommand('insertText', false, sanitized);
    } catch (e) {
        inserted = false;
    }
    if (!inserted) {
        textarea.setRangeText(sanitized, start, end, 'end');
        const cursor = start + sanitized.length;
        textarea.setSelectionRange(cursor, cursor);
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
    }
    updatePhotransCompareOriginalHighlight();
}

function handlePhotransCut(event) {
    if (photransEditorMode !== 'compare') return;
    const textarea = event.currentTarget;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    if (start === null || end === null || end <= start) return;
    const selected = textarea.value.slice(start, end);
    if (!selected.includes('\n')) return;
    if (event.clipboardData) {
        event.clipboardData.setData('text/plain', selected);
    }
    event.preventDefault();
    replacePhotransSelectionKeepingLines('');
}

function setPhotransEditorMode(mode) {
    const previousMode = photransEditorMode;
    photransEditorMode = mode === 'compare' ? 'compare' : 'normal';
    const layout = document.getElementById('photransEditorLayout');
    const originalPane = document.getElementById('photransCompareOriginalPane');
    const paneTitle = document.getElementById('photransPaneTitle');
    const normalBtn = document.getElementById('photransEditorNormalModeBtn');
    const compareBtn = document.getElementById('photransEditorCompareModeBtn');
    const textarea = document.getElementById('photransEditorTextarea');
    const isCompare = photransEditorMode === 'compare';
    if (layout) layout.classList.toggle('compare-mode', isCompare);
    if (originalPane) originalPane.style.display = isCompare ? 'flex' : 'none';
    if (paneTitle) paneTitle.style.display = isCompare ? 'block' : 'none';
    if (normalBtn) {
        normalBtn.classList.toggle('active', !isCompare);
        normalBtn.setAttribute('aria-pressed', String(!isCompare));
    }
    if (compareBtn) {
        compareBtn.classList.toggle('active', isCompare);
        compareBtn.setAttribute('aria-pressed', String(isCompare));
    }
    if (isCompare) {
        ensurePhotransCompareLines();
    } else {
        if (previousMode === 'compare' && textarea) {
            const trimmed = trimTrailingBlankLines(textarea.value);
            if (textarea.value !== trimmed) {
                const oldStart = typeof textarea.selectionStart === 'number' ? textarea.selectionStart : 0;
                const oldEnd = typeof textarea.selectionEnd === 'number' ? textarea.selectionEnd : oldStart;
                textarea.value = trimmed;
                const maxPos = trimmed.length;
                textarea.setSelectionRange(Math.min(oldStart, maxPos), Math.min(oldEnd, maxPos));
                syncPhotransEditorToMain();
            }
        }
    }
    updatePhotransEditorView();
    updatePhotransCompareOriginalHighlight();
    if (textarea) {
        textarea.focus();
        ensurePhotransEditorCaretVisible();
    }
}

function openLyricsPhotransEditor() {
    const main = document.getElementById('lyricsPhotrans');
    const modal = document.getElementById('lyricsPhotransEditorModal');
    const textarea = document.getElementById('photransEditorTextarea');
    if (!main || !modal || !textarea) return;
    const mainStart = typeof main.selectionStart === 'number' ? main.selectionStart : main.value.length;
    const mainEnd = typeof main.selectionEnd === 'number' ? main.selectionEnd : mainStart;
    const originalValue = document.getElementById('lyricsOriginal')?.value || '';
    const openInCompare = originalValue.trim() !== '';
    textarea.value = main.value;
    modal.style.display = 'flex';
    document.body.classList.add('lyrics-editor-open');
    setPhotransEditorMode(openInCompare ? 'compare' : 'normal');
    window.requestAnimationFrame(function () {
        textarea.focus();
        if (openInCompare) {
            const lastNonEmptyPos = getLastNonEmptyPhotransPosition();
            textarea.setSelectionRange(lastNonEmptyPos, lastNonEmptyPos);
        } else {
            const maxPos = textarea.value.length;
            textarea.setSelectionRange(Math.min(mainStart, maxPos), Math.min(mainEnd, maxPos));
        }
        updatePhotransEditorView();
        ensurePhotransEditorCaretVisible();
        updatePhotransCompareOriginalHighlight();
    });
}

function closeLyricsPhotransEditor() {
    const modal = document.getElementById('lyricsPhotransEditorModal');
    if (!modal) return;
    const editor = document.getElementById('photransEditorTextarea');
    if (editor) {
        const trimmed = trimTrailingBlankLines(editor.value);
        if (editor.value !== trimmed) {
            editor.value = trimmed;
        }
    }
    syncPhotransEditorToMain();
    photransEditorMode = 'normal';
    modal.style.display = 'none';
    if (!isAnyLyricsEditorOpen()) {
        document.body.classList.remove('lyrics-editor-open');
    }
    const main = document.getElementById('lyricsPhotrans');
    if (main) main.focus();
    triggerLyricsEditorAutoSave();
}

function initLyricsEditors() {
    const originalEditor = document.getElementById('originalEditorTextarea');
    const originalGutter = document.getElementById('originalEditorGutter');
    if (originalEditor) {
        originalEditor.addEventListener('input', function () {
            syncOriginalEditorToMain();
            updateOriginalEditorView();
        });
        originalEditor.addEventListener('scroll', function () {
            syncEditorGutterScroll(originalEditor, originalGutter);
        });
    }
    const translatedEditor = document.getElementById('translatedEditorTextarea');
    const translatedGutter = document.getElementById('translatedEditorGutter');
    if (translatedEditor) {
        translatedEditor.addEventListener('input', onTranslatedEditorInput);
        translatedEditor.addEventListener('keydown', handleTranslatedEditorKeyDown);
        translatedEditor.addEventListener('beforeinput', handleTranslatedEditorBeforeInput);
        translatedEditor.addEventListener('paste', handleTranslatedPaste);
        translatedEditor.addEventListener('cut', handleTranslatedCut);
        translatedEditor.addEventListener('scroll', function () {
            syncEditorGutterScroll(translatedEditor, translatedGutter);
            if (translatedEditorMode === 'compare') {
                syncComparePanesScroll();
            }
        });
        ['click', 'keyup', 'mouseup', 'focus', 'select'].forEach(eventName => {
            translatedEditor.addEventListener(eventName, updateTranslatedEditorCursorLine);
        });
        document.addEventListener('selectionchange', function () {
            if (document.activeElement === translatedEditor) {
                updateTranslatedEditorCursorLine();
            }
        });
    }

    const compareOriginalLinesEl = document.getElementById('compareOriginalLines');
    if (compareOriginalLinesEl) {
        compareOriginalLinesEl.addEventListener('scroll', function () {
            if (translatedEditorMode === 'compare') {
                syncCompareScrollFromOriginal();
            }
        });
    }

    const photransEditor = document.getElementById('photransEditorTextarea');
    const photransGutter = document.getElementById('photransEditorGutter');
    if (photransEditor) {
        photransEditor.addEventListener('input', onPhotransEditorInput);
        photransEditor.addEventListener('keydown', handlePhotransEditorKeyDown);
        photransEditor.addEventListener('beforeinput', handlePhotransEditorBeforeInput);
        photransEditor.addEventListener('paste', handlePhotransPaste);
        photransEditor.addEventListener('cut', handlePhotransCut);
        photransEditor.addEventListener('scroll', function () {
            syncEditorGutterScroll(photransEditor, photransGutter);
            if (photransEditorMode === 'compare') {
                syncPhotransComparePanesScroll();
            }
        });
        ['click', 'keyup', 'mouseup', 'focus', 'select'].forEach(eventName => {
            photransEditor.addEventListener(eventName, updatePhotransEditorCursorLine);
        });
        document.addEventListener('selectionchange', function () {
            if (document.activeElement === photransEditor) {
                updatePhotransEditorCursorLine();
            }
        });
    }

    const photransCompareOriginalLinesEl = document.getElementById('photransCompareOriginalLines');
    if (photransCompareOriginalLinesEl) {
        photransCompareOriginalLinesEl.addEventListener('scroll', function () {
            if (photransEditorMode === 'compare') {
                syncPhotransCompareScrollFromOriginal();
            }
        });
    }

    const mainOriginal = document.getElementById('lyricsOriginal');
    if (mainOriginal) {
        mainOriginal.addEventListener('input', function () {
            if (!syncingOriginalEditorToMain) {
                const modal = document.getElementById('lyricsOriginalEditorModal');
                if (originalEditor && modal && modal.style.display !== 'none' && originalEditor.value !== mainOriginal.value) {
                    originalEditor.value = mainOriginal.value;
                    updateOriginalEditorView();
                }
            }
            const translatedModal = document.getElementById('lyricsTranslatedEditorModal');
            if (translatedModal && translatedModal.style.display !== 'none') {
                updateTranslatedEditorView();
                updateCompareOriginalHighlight();
            }
            const photransModal = document.getElementById('lyricsPhotransEditorModal');
            if (photransModal && photransModal.style.display !== 'none') {
                updatePhotransEditorView();
                updatePhotransCompareOriginalHighlight();
            }
        });
    }
    const mainTranslated = document.getElementById('lyricsTranslated');
    if (mainTranslated) {
        mainTranslated.addEventListener('input', function () {
            if (syncingTranslatedEditorToMain) return;
            if (translatedEditorCardElement) return;
            const modal = document.getElementById('lyricsTranslatedEditorModal');
            if (translatedEditor && modal && modal.style.display !== 'none' && translatedEditor.value !== mainTranslated.value) {
                translatedEditor.value = mainTranslated.value;
                updateTranslatedEditorView();
                updateCompareOriginalHighlight();
            }
        });
    }
    const mainPhotrans = document.getElementById('lyricsPhotrans');
    if (mainPhotrans) {
        mainPhotrans.addEventListener('input', function () {
            if (syncingPhotransEditorToMain) return;
            const modal = document.getElementById('lyricsPhotransEditorModal');
            if (photransEditor && modal && modal.style.display !== 'none' && photransEditor.value !== mainPhotrans.value) {
                photransEditor.value = mainPhotrans.value;
                updatePhotransEditorView();
                updatePhotransCompareOriginalHighlight();
            }
        });
    }

    const furiganaModal = document.getElementById('fullscreenOriginalFurigana');
    const assistModal = document.getElementById('fullscreenOriginalPhotransAssist');
    const furiganaMain = document.getElementById('useFurigana');
    const assistMain = document.getElementById('photransAssistEnabled');
    if (furiganaModal && furiganaMain) {
        furiganaModal.addEventListener('change', function () {
            furiganaMain.checked = furiganaModal.checked;
            furiganaMain.dispatchEvent(new Event('change', { bubbles: true }));
        });
        furiganaMain.addEventListener('change', function () {
            furiganaModal.checked = furiganaMain.checked;
        });
    }
    if (assistModal && assistMain) {
        assistModal.addEventListener('change', function () {
            assistMain.checked = assistModal.checked;
            assistMain.dispatchEvent(new Event('change', { bubbles: true }));
        });
        assistMain.addEventListener('change', function () {
            assistModal.checked = assistMain.checked;
        });
    }
    ['lyricsRomaName', 'lyricsRomaFold', 'lyricsRomaButtonEnabled', 'lyricsRomaButtonOmitPhotrans',
        'lyricsMultiColorMode', 'lyricsMultiErrMsgOff', 'useFurigana'].forEach(function (id) {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('input', updateLyricsValidation);
        el.addEventListener('change', updateLyricsValidation);
    });

    document.addEventListener('keydown', function (event) {
        if (event.key !== 'Escape') return;
        if (isLyricsEditorOpen('lyricsOriginalEditorModal')) {
            closeLyricsOriginalEditor();
            return;
        }
        if (isLyricsEditorOpen('lyricsTranslatedEditorModal')) {
            closeLyricsTranslatedEditor();
            return;
        }
        if (isLyricsEditorOpen('lyricsPhotransEditorModal')) {
            closeLyricsPhotransEditor();
        }
    });
}

function getCheckboxValue(id) {
    const element = document.getElementById(id);
    return element ? element.checked : false;
}

function applyLjTemplate(text, shouldApply) {
    if (!text) return '';
    if (!shouldApply) return text;
    return text.includes('=') ? `{{lj|1=${text}}}` : `{{lj|${text}}}`;
}

function containsTopLevelEquals(text) {
    const value = text === undefined || text === null ? '' : String(text);
    let depth = 0;
    for (let i = 0; i < value.length; i++) {
        const ch = value[i];
        if (ch === '{' && value[i + 1] === '{') {
            depth++;
            i++;
            continue;
        }
        if (ch === '}' && value[i + 1] === '}') {
            depth = Math.max(0, depth - 1);
            i++;
            continue;
        }
        if (ch === '=' && depth === 0) return true;
    }
    return false;
}

function formatPositionalParamValue(text) {
    const value = text === undefined || text === null ? '' : String(text);
    return containsTopLevelEquals(value) ? `1=${value}` : value;
}

function parseDateParts(value) {
    const text = (value || '').trim();
    let match = /^(\d{4})年(\d{1,2})月(\d{1,2})日$/.exec(text);
    if (!match) {
        match = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(text);
    }
    if (!match) {
        match = /^(\d{4})(\d{2})(\d{2})$/.exec(text);
    }
    if (!match) return null;
    return {
        year: match[1],
        month: String(parseInt(match[2], 10)).padStart(2, '0'),
        day: String(parseInt(match[3], 10)).padStart(2, '0')
    };
}

function formatDateChinese(value) {
    const parts = parseDateParts(value);
    if (!parts) return (value || '').trim();
    return `${parts.year}年${parseInt(parts.month, 10)}月${parseInt(parts.day, 10)}日`;
}

function formatDateISO(value) {
    const parts = parseDateParts(value);
    if (!parts) return (value || '').trim();
    return `${parts.year}-${parts.month}-${parts.day}`;
}

function formatVocalistName(name) {
    if (!name) return '';
    const names = name.split(/[、,，]/).map(n => n.trim()).filter(n => n);
    return names.map(n => `[[${n}]]`).join('、');
}

function formatVocalistNameSimple(name) {
    if (!name) return '';
    const names = name.split(/[、,，]/).map(n => n.trim()).filter(n => n);
    return names.join('、');
}

function generateWikiText() {
    const songNameOriginal = getFormValue('songNameOriginal');
    const songNameTranslated = getFormValue('songNameTranslated');
    const songNameEnglish = getFormValue('songNameEnglish');
    const producerName = getFormValue('producerName');
    const producerEntryName = getFormValue('producerEntryName');
    const vocalistData = getVocalistData();
    const producerTemplate = getFormValue('producerTemplate');

    const imageName = getFormValue('imageName');
    const customColor = getCustomColorValue();
    const imageInfoMode = getFormValue('imageInfoMode') || 'illustrator';
    const illustratorName = getFormValue('illustratorName');
    const animatorName = getFormValue('animatorName');
    const illustratorNameLj = getCheckboxValue('illustratorNameLj');
    const animatorNameLj = getCheckboxValue('animatorNameLj');

    const hasNiconico = getCheckboxValue('hasNiconico');
    const hasBilibili = getCheckboxValue('hasBilibili');
    const hasYouTube = getCheckboxValue('hasYouTube');
    const nndId = getFormValue('nndId');
    const nndDateRaw = getFormValue('nndDate');
    const nndDate = formatDateChinese(nndDateRaw);
    const nndDateISO = formatDateISO(nndDateRaw);
    const nndDeleted = getCheckboxValue('nndDeleted');
    const nndFinalView = getFormValue('nndFinalView');
    const bbId = getFormValue('bbId');
    const bbDateRaw = getFormValue('bbDate');
    const bbDate = formatDateChinese(bbDateRaw);
    const bbDateISO = formatDateISO(bbDateRaw);
    const bbDeleted = getCheckboxValue('bbDeleted');
    const bbFinalView = getFormValue('bbFinalView');
    const ytId = getFormValue('ytId');
    const ytDateRaw = getFormValue('ytDate');
    const ytDate = formatDateChinese(ytDateRaw);
    const ytDateISO = formatDateISO(ytDateRaw);
    const ytDeleted = getCheckboxValue('ytDeleted');
    const ytFinalView = getFormValue('ytFinalView');
    const otherSubmissions = getOtherSubmissionsData().filter(submission => submission.id || submission.date);
    const otherAlbums = getOtherAlbumsData().filter(album => album.name);
    const extraSections = getExtraSectionsData();

    const nrank = getFormValue('nrank');
    const brank = getFormValue('brank');
    const yrank = getFormValue('yrank');

    const postTextOriginal = getFormValue('postTextOriginal');
    const postTextTranslated = getFormValue('postTextTranslated');
    const postTextOriginalLj = getCheckboxValue('postTextOriginalLj');
    const postTextIsMultiline = [postTextOriginal, postTextTranslated].some(text => text && text.split(/\r?\n/).length > 1);
    const postTextCreditType = getFormValue('postTextCreditType') || 'producer';
    const postTextCreditCustom = getFormValue('postTextCreditCustom');

    let songLanguage = getFormValue('songLanguage');
    const songLanguageOther = getFormValue('songLanguageOther');
    if (songLanguage === '其它' && songLanguageOther) {
        songLanguage = songLanguageOther;
    }
    let songType = getFormValue('songType');
    const songTypeOther = getFormValue('songTypeOther');
    if (songType === '其它' && songTypeOther) {
        songType = songTypeOther;
    }
    const albumName = getFormValue('albumName');
    const albumNameLj = getCheckboxValue('albumNameLj');
    const producerNationality = getFormValue('producerNationality');
    const otherNationality = getFormValue('otherNationality');

    const staffData = getStaffData().filter(staff => staff.role && staff.name);
    const introAdvancedParams = getAdvancedParamsData('intro');
    const introTemplateParams = introAdvancedParams.filter(param => !param.key.startsWith('__'));
    const introVocalistMode = getAdvancedParamValue('intro', '__introVocalistMode', 'group');
    const introHideMode = getAdvancedParamValue('intro', '__introHideMode', 'auto');

    const translatorName = getFormValue('translatorName');
    const translatorIsUser = getCheckboxValue('translatorIsUser');
    const translationSource = getFormValue('translationSource');
    const translationSourceName = getFormValue('translationSourceName');
    const lyricsOriginal = trimTrailingLyricsBlankLines(getRawLyricsValue('lyricsOriginal'));
    const lyricsTranslated = trimTrailingLyricsBlankLines(getRawLyricsValue('lyricsTranslated'));
    const lyricsPhotrans = trimTrailingLyricsBlankLines(getRawLyricsValue('lyricsPhotrans'));
    const lyricsRestoreBK = getCheckboxValue('lyricsRestoreBK');
    const lyricsTemplate = getFormValue('lyricsTemplate') || 'LyricsKai';
    const lyricsMultiVersions = getLyricsMultiVersionsData();
    const lyricsAdvancedParams = getAdvancedParamsData('lyrics');
    const lyricsTemplateParams = lyricsAdvancedParams.filter(param => !param.key.startsWith('__'));
    const photransButtonOption = (getAdvancedParamValue('lyrics', '__photransButton', '') || '').trim();
    const useFurigana = getCheckboxValue('useFurigana');
    const mvData = getMvData().filter(mv => mv.id);

    const participateVocaloidCollection = getCheckboxValue('participateVocaloidCollection');
    const vocaloidCollectionSeason = getFormValue('vocaloidCollectionSeason');
    const vocaloidCollectionRank = getFormValue('vocaloidCollectionRank');
    const humanVersion = getFormValue('humanVersion');
    const extraIntro = getFormValue('extraIntro');
    const customImageInfo = getFormValue('customImageInfo');
    const nndClassExtra = getFormValue('nndClassExtra');
    const bbClassExtra = getFormValue('bbClassExtra');
    const ytClassExtra = getFormValue('ytClassExtra');
    const bilibiliVideoExtraParams = getFormValue('bilibiliVideoExtraParams');
    const songboxAdvancedParams = getAdvancedParamsData('songbox');
    const useTabsMode = getCheckboxValue('useTabsMode');
    const tabsTemplateStyle = getFormValue('tabsTemplateStyle') || 'tabs';
    const tabsPrimaryLabel = getFormValue('tabsPrimaryLabel');
    const tabsExtraParams = getFormValue('tabsExtraParams');
    const tabsVersions = getTabsVersionsData();
    const tabsLeadPlacement = getFormValue('tabsLeadPlacement') || 'inside';
    const tabsPostTextPlacement = getFormValue('tabsPostTextPlacement') || 'outside';
    const topTemplates = getTopTemplatesData();
    const removeReferencesSection = getCheckboxValue('removeReferencesSection') && !hasGeneratedReferences();

    const additionalTemplates = getAdditionalTemplatesData();
    const additionalCategories = getAdditionalCategoriesData();

    const songNameOriginalLj = getCheckboxValue('songNameOriginalLj');
    const producerNameLj = getCheckboxValue('producerNameLj');
    
    const producerLinks = buildProducerLinksFromForm();
    const producerLink = producerLinks.join('、');
    const producerDisplayLink = producerLinks.join('、');

    const isAlbumSong = getCheckboxValue('isAlbumSong');
    const music163Link = getFormValue('music163Link');
    const music163NotFound = getCheckboxValue('music163NotFound');

    const hasValidVocalist = vocalistData.some(v => v.name && v.engine);
    if (!songNameOriginal || !producerName || vocalistData.length === 0 || !hasValidVocalist) {
        showToast('请填写所有必填项（歌姬名称和合成引擎）！', 'error');
        return;
    }

    if (isAlbumSong && !albumName) {
        showToast('专辑曲必须填写收录专辑！', 'error');
        return;
    }

    const albumReleaseDate = formatDateChinese(getFormValue('albumReleaseDate'));
    if (isAlbumSong && !albumReleaseDate) {
        showToast('专辑曲必须填写专辑发行日期！', 'error');
        return;
    }

    if (songLanguage === '其它' && !songLanguageOther) {
        showToast('请填写其它歌曲语言名称！', 'error');
        return;
    }

    if (songType === '其它' && !songTypeOther) {
        showToast('请填写其它歌曲类型名称！', 'error');
        return;
    }

    if (producerNationality === '其它' && !otherNationality) {
        showToast('请填写P主国籍！', 'error');
        return;
    }

    if (isAlbumSong && !music163NotFound && !extractMusic163Id(music163Link)) {
        showToast('请填写有效的网易云音乐单曲链接！', 'error');
        return;
    }

    if (participateVocaloidCollection && !vocaloidCollectionSeason) {
        showToast('参与The VOCALOID Collection活动时请填写活动场次！', 'error');
        return;
    }

    const useNiconico = !isAlbumSong && hasNiconico;
    const useBilibili = !isAlbumSong && hasBilibili;
    const useYouTube = !isAlbumSong && hasYouTube;

    const lyricsIssues = getLyricsValidationIssues();
    if (lyricsIssues.errors.length) {
        updateLyricsValidation();
        showToast(lyricsIssues.errors[0], 'error');
        return;
    }

    let wikiText = '';

    const useTitleReplacement = getCheckboxValue('titleReplacement');
    if (useTitleReplacement && songNameOriginal) {
        wikiText += `{{标题替换|${formatPositionalParamValue(applyLjTemplate(songNameOriginal, songNameOriginalLj))}}}\n`;
    }

    if (topTemplates.length > 0) {
        topTemplates.forEach(template => {
            const templateName = (template.name || '').trim();
            if (!templateName) return;
            const extraParams = (template.params || '').trim().replace(/^\|+/, '');
            wikiText += extraParams ? `{{${templateName}|${extraParams}}}\n` : `{{${templateName}}}\n`;
        });
    }

    const engineParts = getUniqueEngineParts(vocalistData);
    const engineParam = engineParts.join('|');
    
    let rankParams = '';
    if (nrank) rankParams += `|nrank=${nrank}`;
    if (brank) rankParams += `|brank=${brank}`;
    if (yrank) rankParams += `|yrank=${yrank}`;
    
    const honorBlock = (nrank || brank || yrank)
        ? `{{虚拟歌手歌曲荣誉题头|${engineParam}${rankParams}}}\n`
        : '';

    const songboxParamsMap = new Map();
    const songboxParamOrder = [];
    const setSongboxParam = (key, value) => {
        if (!key) return;
        if (!songboxParamsMap.has(key)) songboxParamOrder.push(key);
        songboxParamsMap.set(key, value === undefined || value === null ? '' : String(value));
    };

    if (imageName) {
        setSongboxParam('image', imageName);
    }

    let imageInfo = '';
    if (imageInfoMode === 'custom') {
        imageInfo = customImageInfo;
    } else if (imageInfoMode === 'illustrator' && illustratorName) {
        const formattedIllustrator = applyLjTemplate(illustratorName, illustratorNameLj);
        imageInfo = `Illustration by ${formattedIllustrator}`;
    } else if (imageInfoMode === 'animator' && animatorName) {
        const formattedAnimator = applyLjTemplate(animatorName, animatorNameLj);
        imageInfo = `Movie by ${formattedAnimator}`;
    }
    if (imageInfo) {
        setSongboxParam('图片信息', imageInfo);
    }

    if (customColor) {
        setSongboxParam('颜色', customColor);
    }

    const vocalistNamesSongboxDisplay = formatVocalistNamesSongboxDisplay(vocalistData);
    const vocalistNamesIntroDisplay = formatVocalistNamesDisplay(vocalistData);
    setSongboxParam('演唱', vocalistNamesSongboxDisplay);

    const customSongNameMarkup = getFormValue('customSongNameMarkup');
    if (customSongNameMarkup) {
        setSongboxParam('歌曲名称', customSongNameMarkup);
    } else {
        setSongboxParam('歌曲名称', getAutoSongNameDisplay());
    }

    setSongboxParam('P主', producerLink);

    const postCards = [];

    const platformPostDates = [];
    if (useNiconico && nndId) {
        platformPostDates.push(nndDateISO);
    }
    if (useBilibili && bbId) {
        platformPostDates.push(bbDateISO);
    }
    if (useYouTube && ytId) {
        platformPostDates.push(ytDateISO);
    }

    let useUnifiedPostTime = false;
    let unifiedPostTime = '';
    let unifiedPostTimeISO = '';
    if (platformPostDates.length > 0 && platformPostDates.every(d => d && d === platformPostDates[0])) {
        useUnifiedPostTime = true;
        unifiedPostTimeISO = platformPostDates[0];
        unifiedPostTime = formatDateChinese(unifiedPostTimeISO);
    }

    if (useUnifiedPostTime) {
        setSongboxParam('投稿时间', unifiedPostTimeISO);
    }

    if (useNiconico && nndId && !nndDeleted) {
        setSongboxParam('nnd_id', nndId);
    }
    if (useNiconico && nndDate && !useUnifiedPostTime && !nndDeleted) {
        setSongboxParam('nnd_date', nndDateISO);
    }

    if (useBilibili && bbId && !bbDeleted) {
        setSongboxParam('bb_id', bbId);
    }
    if (useBilibili && bbDate && !useUnifiedPostTime && !bbDeleted) {
        setSongboxParam('bb_date', bbDateISO);
    }

    if (useYouTube && ytId && !ytDeleted) {
        setSongboxParam('yt_id', ytId);
    }
    if (useYouTube && ytDate && !useUnifiedPostTime && !ytDeleted) {
        setSongboxParam('yt_date', ytDateISO);
    }

    if (useNiconico && nndId && nndDeleted) {
        let card = `{{VOCALOID Songbox/card|nnd|${nndId}|${nndDateISO}`;
        if (nndFinalView) {
            card += `|再生=${formatNumberWithCommas(nndFinalView)}|class=${buildDeletedCardClass(nndClassExtra)}`;
        } else {
            card += `|class=${buildDeletedCardClass(nndClassExtra)}`;
        }
        card += `}}`;
        postCards.push(card);
    }

    if (useBilibili && bbId && bbDeleted) {
        let card = `{{VOCALOID Songbox/card|bb|${bbId}|${bbDateISO}`;
        if (bbFinalView) {
            card += `|再生=${formatNumberWithCommas(bbFinalView)}|class=${buildDeletedCardClass(bbClassExtra)}`;
        } else {
            card += `|class=${buildDeletedCardClass(bbClassExtra)}`;
        }
        card += `}}`;
        postCards.push(card);
    }

    if (useYouTube && ytId && ytDeleted) {
        let card = `{{VOCALOID Songbox/card|yt|${ytId}|${ytDateISO}`;
        if (ytFinalView) {
            card += `|再生=${formatNumberWithCommas(ytFinalView)}|class=${buildDeletedCardClass(ytClassExtra)}`;
        } else {
            card += `|class=${buildDeletedCardClass(ytClassExtra)}`;
        }
        card += `}}`;
        postCards.push(card);
    }

    otherSubmissions.forEach(submission => {
        let card = `{{VOCALOID Songbox/card|${submission.platform}|${submission.id}|${formatDateISO(submission.date)}`;
        if (submission.version) {
            card += `|${submission.version}`;
        }
        if (submission.finalView && submission.deleted) {
            card += `|${submission.finalViewKey || '再生'}=${formatNumberWithCommas(submission.finalView)}`;
        }
        if (submission.deleted) {
            card += `|class=${buildDeletedCardClass(submission.extraClass)}`;
        }
        (submission.extraParams || '').split(/\r?\n/).map(line => line.trim().replace(/^\|+/, '')).filter(Boolean).forEach(line => {
            card += `|${line}`;
        });
        card += `}}`;
        postCards.push(card);
    });

    if (postCards.length > 0) {
        setSongboxParam('投稿', postCards.join(''));
    }

    if (albumName) {
        let allAlbums = [{ name: albumName, lj: albumNameLj }];
        if (otherAlbums && otherAlbums.length > 0) {
            allAlbums = allAlbums.concat(otherAlbums);
        }
        setSongboxParam('收录专辑', formatAlbumList(allAlbums));
    }

    songboxAdvancedParams.forEach(param => {
        if (!param || !param.key || param.key.startsWith('__')) return;
        setSongboxParam(param.key, param.value);
    });

    const buildSongboxFromState = (paramMap, paramOrder) => {
        let block = `{{VOCALOID_Songbox\n`;
        paramOrder.forEach(key => {
            block += `|${key} = ${paramMap.get(key)}\n`;
        });
        block += `}}\n`;
        return block;
    };

    const songboxBlock = buildSongboxFromState(songboxParamsMap, songboxParamOrder);

    let postTextBlock = '';
    if (postTextOriginal || postTextTranslated) {
        let formattedPostTextOriginal;
        if (postTextIsMultiline && postTextOriginalLj) {
            formattedPostTextOriginal = `{{ljd|${formatPositionalParamValue(postTextOriginal)}}}`;
        } else {
            formattedPostTextOriginal = applyLjTemplate(postTextOriginal, postTextOriginalLj);
        }
        let postTextCreditSuffix = '';
        if (postTextCreditType !== 'none') {
            let postTextCredit;
            if (postTextCreditType === 'producerLj') {
                postTextCredit = `${applyLjTemplate(producerName, true)}投稿文`;
            } else if (postTextCreditType === 'plain') {
                postTextCredit = '投稿文';
            } else if (postTextCreditType === 'custom') {
                postTextCredit = postTextCreditCustom || `${producerName}投稿文`;
            } else {
                postTextCredit = `${producerName}投稿文`;
            }
            postTextCreditSuffix = containsTopLevelEquals(postTextCredit) ? `|2=${postTextCredit}` : `|${postTextCredit}`;
        }
        let cquoteBody = formattedPostTextOriginal;
        if (postTextTranslated) {
            cquoteBody += `\n----\n${postTextTranslated}`;
        }
        postTextBlock += `{{Cquote|${formatPositionalParamValue(cquoteBody)}${postTextCreditSuffix}}}\n`;
    }

    const postDatesForLead = [];
    if (!isAlbumSong) {
        if (useNiconico && nndId) {
            postDatesForLead.push({ date: nndDate, site: 'niconico' });
        }
        if (useYouTube && ytId) {
            postDatesForLead.push({ date: ytDate, site: 'YouTube' });
        }
        if (useBilibili && bbId) {
            postDatesForLead.push({ date: bbDate, site: 'bilibili' });
        }
    }

    const mechanicalLeadFirstParagraph = buildLeadFirstParagraphFromContext({
        songNameOriginal,
        songNameOriginalLj,
        songNameTranslated,
        producerDisplayLink,
        vocalistNamesIntroDisplay,
        engineParts,
        isAlbumSong,
        albumName,
        albumNameLj,
        albumReleaseDate,
        otherAlbums,
        postDates: postDatesForLead,
        songLanguage,
        songType
    });
    const customIntroEnabled = getCheckboxValue('customIntroEnabled');
    const customIntroText = getFormValue('customIntroText');
    const leadFirstParagraph = (customIntroEnabled && customIntroText) ? customIntroText : mechanicalLeadFirstParagraph;
    let leadBlock = `
${leadFirstParagraph}
`;

    if (extraIntro) {
        const extraIntroParagraphs = extraIntro.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
        if (extraIntroParagraphs.length > 0) {
            leadBlock += `\n${extraIntroParagraphs.join('\n\n')}\n`;
        }
    }

    if (participateVocaloidCollection && vocaloidCollectionSeason) {
        leadBlock += `\n本曲参与了[[The VOCALOID Collection|${applyLjTemplate('ボカコレ' + vocaloidCollectionSeason, true)}]]活动`;
        if (vocaloidCollectionRank) {
            leadBlock += `并获得${vocaloidCollectionRank}`;
        }
        leadBlock += `。\n`;
    }

    if (humanVersion) {
        leadBlock += `\n另有由${humanVersion}演唱的人声本家。\n`;
    }

    let tabsBlock = '';
    if (useTabsMode) {
        const tabEntries = [];
        const mainParts = [];
        if (honorBlock.trim()) mainParts.push(honorBlock.trim());
        mainParts.push(songboxBlock.trim());
        if (tabsPostTextPlacement === 'inside' && postTextBlock.trim()) mainParts.push(postTextBlock.trim());
        if (tabsLeadPlacement === 'inside' && leadBlock.trim()) mainParts.push(leadBlock.trim());
        tabEntries.push({ label: tabsPrimaryLabel || '版本1', content: mainParts.join('\n\n') });

        tabsVersions.forEach(version => {
            const parts = [];
            if (version.honor) parts.push(version.honor.trim());
            const versionParamsMap = new Map(songboxParamsMap);
            const versionParamOrder = [...songboxParamOrder];
            const setVersionParam = (key, value) => {
                if (!key || value === undefined || value === null || String(value).trim() === '') return;
                if (!versionParamsMap.has(key)) versionParamOrder.push(key);
                versionParamsMap.set(key, String(value));
            };
            if (version.image) setVersionParam('image', version.image);
            if (version.imageInfo) setVersionParam('图片信息', version.imageInfo);
            if (version.color) setVersionParam('颜色', version.color);
            if (version.vocalist) setVersionParam('演唱', version.vocalist);
            if (version.songName) setVersionParam('歌曲名称', version.songName);
            if (version.producer) setVersionParam('P主', version.producer);
            if (version.submissionCards) setVersionParam('投稿', version.submissionCards);
            (version.extraParams || '').split(/\r?\n/).forEach(line => {
                const trimmed = line.trim();
                if (!trimmed) return;
                const eqIndex = trimmed.indexOf('=');
                if (eqIndex > 0) {
                    const key = trimmed.slice(0, eqIndex).trim();
                    const value = trimmed.slice(eqIndex + 1).trim();
                    if (!key) return;
                    if (!value) {
                        if (versionParamsMap.has(key)) {
                            versionParamsMap.delete(key);
                            const orderIndex = versionParamOrder.indexOf(key);
                            if (orderIndex >= 0) versionParamOrder.splice(orderIndex, 1);
                        }
                    } else {
                        setVersionParam(key, value);
                    }
                }
            });
            parts.push(buildSongboxFromState(versionParamsMap, versionParamOrder).trim());
            if (tabsPostTextPlacement === 'inside' && version.postText) {
                parts.push(version.postText.trim());
            }
            if (version.intro) parts.push(version.intro.trim());
            tabEntries.push({ label: version.label || `版本${tabEntries.length + 1}`, content: parts.join('\n\n') });
        });

        tabsBlock += `{{${tabsTemplateStyle}\n`;
        if (tabsExtraParams) {
            tabsExtraParams.split(/\r?\n/).map(line => line.trim().replace(/^\|+/, '')).filter(Boolean).forEach(line => {
                tabsBlock += `|${line}\n`;
            });
        }
        tabEntries.forEach((entry, index) => {
            const number = index + 1;
            if (tabsTemplateStyle === 'tabs/core') {
                tabsBlock += `|label${number}=${entry.label}\n|text${number}=\n${entry.content}\n`;
            } else {
                tabsBlock += `|bt${number}=${entry.label}\n|tab${number}=\n${entry.content}\n`;
            }
        });
        tabsBlock += `}}\n`;
    }

    if (useTabsMode) {
        wikiText += tabsBlock;
        wikiText += formatExtraSections(extraSections, 'beforeLead');
        if (tabsPostTextPlacement !== 'inside') {
            wikiText += postTextBlock;
        }
        if (tabsLeadPlacement === 'outside') {
            wikiText += leadBlock;
        }
    } else {
        wikiText += honorBlock;
        wikiText += songboxBlock;
        wikiText += formatExtraSections(extraSections, 'beforeLead');
        wikiText += postTextBlock;
        wikiText += leadBlock;
    }

    wikiText += formatExtraSections(extraSections, 'afterLead');

    wikiText += `\n== 歌曲 ==\n`;

    if (staffData.length > 0) {
        const staffGroups = [];
        const staffGroupMap = new Map();
        staffData.forEach(staff => {
            const role = (staff.role || '').trim();
            if (!role) return;
            let group = staffGroupMap.get(role);
            if (!group) {
                group = { role, members: [] };
                staffGroupMap.set(role, group);
                staffGroups.push(group);
            }
            group.members.push({ name: staff.name, lj: !!staff.lj });
        });

        const formatStaffListMembers = (members) => {
            const segments = [];
            (members || []).forEach(member => {
                const name = (member.name || '').trim();
                if (!name) return;
                const lj = !!member.lj;
                const last = segments[segments.length - 1];
                if (last && last.lj === lj) {
                    last.names.push(name);
                } else {
                    segments.push({ lj, names: [name] });
                }
            });
            return segments.map(segment => {
                const joined = segment.names.join('<br/>');
                return segment.lj ? applyLjTemplate(joined, true) : joined;
            }).join('<br/>');
        };

        const uniqueStaffCount = new Set(staffData.map(staff => staff.name)).size;
        const useHideTemplate = introHideMode === 'always' ? true : (introHideMode === 'never' ? false : uniqueStaffCount > 5);

        let staffContent = `{{VOCALOID Songbox Introduction\n`;
        introTemplateParams.forEach(param => {
            staffContent += `|${param.key} = ${param.value}\n`;
        });
        
        let groupNum = 1;
        staffGroups.forEach(group => {
            staffContent += `|group${groupNum} = ${group.role}\n`;
            staffContent += `|list${groupNum} = ${formatStaffListMembers(group.members)}\n`;
            groupNum++;
        });

        const vocalistForStaff = formatVocalistNamesPlain(vocalistData);
        if (introVocalistMode === 'param') {
            staffContent += `|演唱 = ${vocalistForStaff}\n`;
        } else {
            staffContent += `|group${groupNum} = 演唱\n`;
            staffContent += `|list${groupNum} = ${vocalistForStaff}\n`;
        }

        staffContent += `}}\n\n`;

        if (useHideTemplate) {
            wikiText += `<div style="float:right">{{Hide|标题=本曲制作人一览|内容=\n`;
            wikiText += staffContent;
            wikiText += `}}</div>\n\n`;
        } else {
            wikiText += staffContent;
        }
    }

    if (isAlbumSong) {
        if (music163NotFound) {
            // 网易云没有这首歌，使用BilibiliVideo
            if (mvData.length > 0) {
                mvData.forEach((mv, index) => {
                    if (mvData.length > 1 || !mv.isOriginal) {
                        wikiText += `; ${mv.version}\n`;
                    }
                    wikiText += `${formatBilibiliVideoTemplate(mv.id, mv.isOriginal ? bilibiliVideoExtraParams : mv.extraParams)}\n`;
                    if (index < mvData.length - 1) {
                        wikiText += `\n`;
                    }
                });
                wikiText += `\n`;
            }
        } else {
            // 使用网易云音乐模板
            const music163Id = extractMusic163Id(music163Link);
            if (music163Id) {
                wikiText += `'''专辑版'''\n`;
                wikiText += `{{music163|id=${music163Id}}}\n`;
            }
        }
    } else {
        // 普通模式
        if (useBilibili && bbId) {
            wikiText += `${formatBilibiliVideoTemplate(bbId, bilibiliVideoExtraParams)}\n`;
            
            const otherMvVersions = mvData.filter(mv => !mv.isOriginal);
            if (otherMvVersions.length > 0) {
                wikiText += `\n`;
                otherMvVersions.forEach((mv, index) => {
                    wikiText += `; ${mv.version}\n`;
                    wikiText += `${formatBilibiliVideoTemplate(mv.id, mv.extraParams)}\n`;
                });
            }
            wikiText += `\n`;
        } else if (mvData.length > 0) {
            mvData.forEach((mv, index) => {
                if (mvData.length > 1 || !mv.isOriginal) {
                    wikiText += `; ${mv.version}\n`;
                }
                wikiText += `${formatBilibiliVideoTemplate(mv.id, mv.isOriginal ? bilibiliVideoExtraParams : mv.extraParams)}\n`;
                if (index < mvData.length - 1) {
                    wikiText += `\n`;
                }
            });
            wikiText += `\n`;
        }
    }

    wikiText += formatExtraSections(extraSections, 'afterSong');
    if (!wikiText.endsWith('\n\n')) wikiText += '\n';
    wikiText += `== 歌词 ==\n`;

    if (lyricsRestoreBK) {
        wikiText += `{{还原BK}}\n`;
    }

    if (translatorName) {
        if (translatorIsUser) {
            wikiText += `*翻译：[[User:${translatorName}|${translatorName}]]\n`;
        } else {
            wikiText += `*翻译：${translatorName}`;
            if (translationSource && translationSourceName) {
                wikiText += `<ref>翻译转载自[${translationSource} ${translationSourceName}]。</ref>`;
            } else if (translationSource) {
                wikiText += `<ref>翻译转载自[${translationSource}]。</ref>`;
            }
            wikiText += `\n`;
        }
    }

    if (photransButtonOption) {
        const photransButtonParams = photransButtonOption === '1' ? '' : photransButtonOption.replace(/^\|+/, '');
        wikiText += photransButtonParams ? `{{Photrans/button|${photransButtonParams}}}\n` : `{{Photrans/button}}\n`;
    }

    const isMultiLyrics = isLyricsMultiTemplateValue(lyricsTemplate);
    const isColorsMultiLyrics = isLyricsColorsMultiTemplateValue(lyricsTemplate);
    const isRomaLyrics = isRomaLyricsTemplateValue(lyricsTemplate);
    const lyricsUseFurigana = useFurigana && !isRomaLyrics;
    const getEmittedLyricsParams = () => lyricsTemplateParams.filter(param => {
        if (isLyricsParamOutOfScope(param.key, lyricsTemplate)) return false;
        const entry = getAdvancedParamEntry('lyrics', param.key);
        if (entry && entry.key !== '__custom__' && !isAdvancedParamAvailableForBranch(param.key, lyricsTemplate)) {
            return false;
        }
        return true;
    });
    const emittedLyricsParams = getEmittedLyricsParams();
    if (lyricsUseFurigana && !emittedLyricsParams.some(param => param.key === 'hasRuby')) {
        emittedLyricsParams.push({ key: 'hasRuby', value: '1' });
    }

    if (isMultiLyrics) {
        const multiColorMode = isColorsMultiLyrics || !!document.getElementById('lyricsMultiColorMode')?.checked;
        const multiErrMsgOff = !!document.getElementById('lyricsMultiErrMsgOff')?.checked;
        const safeVersionNames = getSafeLyricsMultiVersionNames(lyricsMultiVersions);
        const versionDefinitions = ['original[l]'];
        lyricsMultiVersions.forEach((version, index) => {
            const alias = index === 0 ? '[r,tra]' : '';
            versionDefinitions.push(`${safeVersionNames[index]}${alias}`);
        });
        wikiText += `{{LyricsKai/multi\n`;
        wikiText += `|${versionDefinitions.join('|')}\n`;
        emittedLyricsParams.forEach(param => {
            if (param.key === 'colorsMode' || param.key === 'errMsg') return;
            wikiText += `|${param.key}=${param.value}\n`;
        });
        if (multiColorMode) {
            wikiText += `|colorsMode=on\n`;
        }
        if (multiErrMsgOff) {
            wikiText += `|errMsg=off\n`;
        }
        lyricsMultiVersions.forEach((version, index) => {
            if (version.lang) {
                wikiText += `|${safeVersionNames[index]}lang=${version.lang}\n`;
            }
            if (version.style) {
                wikiText += `|${safeVersionNames[index]}style=${version.style}\n`;
            }
        });
        if (multiColorMode) {
            lyricsMultiVersions.forEach((version, index) => {
                const versionName = safeVersionNames[index];
                const aliasColorParam = index === 0
                    ? emittedLyricsParams.find(param => param.key === 'rColors' || param.key === 'traColors')
                    : null;
                const aliasColorOn = !!(aliasColorParam && String(aliasColorParam.value || '').trim().toLowerCase() === 'on');
                if (version.colors) {
                    if (!aliasColorOn) {
                        wikiText += `|${versionName}Colors=on\n`;
                    }
                } else if (aliasColorOn) {
                    wikiText += `|${versionName}Colors=off\n`;
                }
            });
        }
        wikiText += `|original=\n`;
        if (lyricsOriginal) {
            if (lyricsUseFurigana) {
                wikiText += `{{振假名|template=Photrans\n`;
                wikiText += `|${formatPositionalParamValue(lyricsOriginal)}\n`;
                wikiText += `}}\n`;
            } else {
                wikiText += `${lyricsOriginal}\n`;
            }
        }
        lyricsMultiVersions.forEach((version, index) => {
            wikiText += `|${safeVersionNames[index]}=\n`;
            const content = trimTrailingLyricsBlankLines(version.content || '');
            if (content) {
                wikiText += `${content}\n`;
            }
        });
        wikiText += `}}\n`;
    } else {
        const romaName = getRawLyricsValue('lyricsRomaName').trim();
        const romaButtonEnabled = !!document.getElementById('lyricsRomaButtonEnabled')?.checked;
        const romaButtonOmitPhotrans = !!document.getElementById('lyricsRomaButtonOmitPhotrans')?.checked;
        if (isRomaLyrics && romaButtonEnabled) {
            let romaButtonMarkup = '{{LyricsKai/Roma/button';
            if (romaName) romaButtonMarkup += `|name=${romaName}`;
            if (romaButtonOmitPhotrans) romaButtonMarkup += '|1=off';
            romaButtonMarkup += '}}\n';
            wikiText += romaButtonMarkup;
        }
        if (isRomaLyrics) {
            if (document.getElementById('lyricsRomaFold')?.checked) {
                emittedLyricsParams.push({ key: 'fold', value: 'on' });
            }
            if (romaName) {
                emittedLyricsParams.push({ key: 'name', value: romaName });
            }
        }
        wikiText += `{{${lyricsTemplate}\n`;

        emittedLyricsParams.forEach(param => {
            wikiText += `|${param.key}=${param.value}\n`;
        });

        wikiText += `|original=\n`;
        if (lyricsOriginal) {
            if (lyricsUseFurigana) {
                wikiText += `{{振假名|template=Photrans\n`;
                wikiText += `|${formatPositionalParamValue(lyricsOriginal)}\n`;
                wikiText += `}}\n`;
            } else {
                wikiText += `${lyricsOriginal}\n`;
            }
        }
        wikiText += `|translated=\n`;
        if (lyricsTranslated) {
            wikiText += `${lyricsTranslated}\n`;
        }
        if (isRomaLyrics) {
            wikiText += `|photrans=\n`;
            if (lyricsPhotrans) {
                wikiText += `${lyricsPhotrans}\n`;
            }
        }
        wikiText += `}}\n`;
    }

    wikiText += formatExtraSections(extraSections, 'afterLyrics');

    if (!removeReferencesSection) {
        wikiText += `\n== 注释与外部链接 ==\n`;
        wikiText += `<references/>\n`;
    }

    wikiText += formatExtraSections(extraSections, 'afterReferences');

    if (producerTemplate) {
        wikiText += `{{${producerTemplate}}}\n`;
    }

    vocalistData.forEach(v => {
        if (v.template) {
            wikiText += `${formatVocalistTemplateCall(v)}\n`;
        }
    });

    if (additionalTemplates.length > 0) {
        for (const template of additionalTemplates) {
            const templateName = (template.name || '').trim();
            if (!templateName) continue;
            const extraParams = (template.params || '').trim().replace(/^\|+/, '');
            wikiText += extraParams ? `{{${templateName}|${extraParams}}}\n` : `{{${templateName}}}\n`;
        }
    }

    if (participateVocaloidCollection && vocaloidCollectionSeason) {
        wikiText += `{{The VOCALOID Collection${vocaloidCollectionSeason}}}\n`;
    }

    wikiText += formatExtraSections(extraSections, 'afterTemplates');

    const finalNationality = producerNationality === '其它' ? otherNationality : producerNationality;
    wikiText += `\n[[Category:${finalNationality}音乐作品]]\n`;
    
    vocalistData.forEach(v => {
        if (v.name) {
            const names = splitVocalistNames(v.name)
                .map(name => getVocalistCategoryTokenName(name, v.engine))
                .filter(name => name);
            names.forEach(name => {
                wikiText += `[[Category:${name}歌曲]]\n`;
            });
        }
    });

    for (const engine of engineParts) {
        wikiText += `[[Category:使用${engine}的歌曲]]\n`;
    }

    wikiText += `[[Category:${songLanguage}歌曲]]\n`;

    if (songType === '翻唱') {
        wikiText += `[[Category:翻唱歌曲]]\n`;
    }

    if (isAlbumSong) {
        wikiText += `[[Category:专辑歌曲]]\n`;
    }

    if (additionalCategories.length > 0) {
        for (const category of additionalCategories) {
            wikiText += `[[Category:${category}]]\n`;
        }
    }

    wikiText = trimTrailingBlankLines(wikiText);

    document.getElementById('output').value = wikiText;
    showToast('WikiText生成成功！');
    
    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    const hintBox = document.getElementById('generationHint');
    hintBox.textContent = `于${timeStr}生成的WikiText，生成之后的所有改动不会被同步。如有必要，请重新生成WikiText。`;
    hintBox.style.display = 'block';
    
    document.getElementById('generateBtn').textContent = '重新生成';
    
    document.getElementById('output').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function copyToClipboard(text) {
    if (!text) {
        showToast('没有可复制的内容！', 'error');
        return;
    }

    navigator.clipboard.writeText(text).then(function() {
        showToast('已复制到剪贴板！');
    }).catch(function(err) {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        try {
            document.execCommand('copy');
            showToast('已复制到剪贴板！');
        } catch (e) {
            showToast('复制失败，请手动复制。', 'error');
        }
        document.body.removeChild(textarea);
    });
}

function clearForm() {
    if (confirm('确定要清空所有表单内容吗？')) {
        stopAutoSave();

        document.querySelectorAll('input[type="text"], input[type="date"], textarea').forEach(input => {
            input.value = '';
        });
        const colorBgInput = document.getElementById('customColorBg');
        if (colorBgInput) colorBgInput.value = '#ffffff';
        const colorBgHexInput = document.getElementById('customColorBgHex');
        if (colorBgHexInput) colorBgHexInput.value = 'FFFFFF';
        const colorBgAlphaInput = document.getElementById('customColorBgAlpha');
        if (colorBgAlphaInput) colorBgAlphaInput.value = '80';
        const colorBgAlphaValue = document.getElementById('customColorBgAlphaValue');
        if (colorBgAlphaValue) colorBgAlphaValue.value = '80%';
        const colorTextInput = document.getElementById('customColorText');
        if (colorTextInput) colorTextInput.value = '#000000';
        const colorTextHexInput = document.getElementById('customColorTextHex');
        if (colorTextHexInput) colorTextHexInput.value = '000000';
        const colorTextAlphaInput = document.getElementById('customColorTextAlpha');
        if (colorTextAlphaInput) colorTextAlphaInput.value = '80';
        const colorTextAlphaValue = document.getElementById('customColorTextAlphaValue');
        if (colorTextAlphaValue) colorTextAlphaValue.value = '80%';
        
        document.querySelectorAll('select').forEach(select => {
            select.selectedIndex = 0;
        });
        
        document.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
            checkbox.checked = checkbox.hasAttribute('checked');
        });
        
        document.querySelectorAll('input[type="radio"]').forEach(radio => {
            radio.checked = radio.hasAttribute('checked');
        });
        resetLyricsEditorLineNumberToggles();

        initProducerList();
        initExtraSectionsList();
        initAdditionalTemplatesList();
        initTopTemplatesList();
        initAdditionalCategoriesList();
        initTabsVersionList();
        loadAdvancedParams('intro', []);
        loadAdvancedParams('lyrics', []);
        loadAdvancedParams('songbox', []);
        initStaffList();
        initMvList();
        initVocalistList();
        initOtherSubmissionsList();
        document.getElementById('otherAlbumsList').innerHTML = '';
        lyricsMultiModeActive = false;
        lyricsMultiModeInitialized = false;
        clearLyricsMultiVersions();

        syncFormUI();
        scheduleFormLayout();

        document.getElementById('output').value = '';
        document.getElementById('generateBtn').textContent = '生成WikiText';
        document.getElementById('generationHint').style.display = 'none';
        
        clearSavedFormData();
        showToast('表单已清空');
    }
}

function showToast(message, type = 'success') {
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
        existingToast.remove();
    }

    const toast = document.createElement('div');
    toast.className = `toast${type === 'error' ? ' toast-error' : ''}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(function() {
        toast.remove();
    }, 3000);
}
