// VocaScribe 版本号
const VOCASCRIBE_VERSION = '1015';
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

function formatProducerLink(name, entryName, lj) {
    const trimmedName = (name || '').trim();
    if (!trimmedName) return '';
    const trimmedEntry = (entryName || '').trim();
    if (lj) {
        return trimmedEntry ? `[[${trimmedEntry}|{{lj|${trimmedName}}}]]` : `{{lj|[[${trimmedName}]]}}`;
    }
    return trimmedEntry ? `[[${trimmedEntry}|${trimmedName}]]` : `[[${trimmedName}]]`;
}

function joinChineseNameList(items) {
    const list = (items || []).filter(Boolean);
    if (list.length <= 1) return list.join('');
    if (list.length === 2) return `${list[0]}和${list[1]}`;
    return `${list.slice(0, -1).join('、')}和${list[list.length - 1]}`;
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
            tokens.push(allowLj ? `{{lj|${link}}}` : link);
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
            tokens.push(allowLj ? `{{lj|${link}}}` : link);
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
            tokens.push(allowLj ? `{{lj|${displayName}}}` : displayName);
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

function addProducerItem(producer = {}) {
    const list = document.getElementById('producerList');
    if (!list) return;
    const itemId = producerItemId++;
    const item = document.createElement('div');
    item.className = 'producer-item';
    item.dataset.itemId = itemId;
    item.innerHTML = `
        <input type="text" class="producer-name" placeholder="合作P主名" data-field="producerName">
        <input type="text" class="producer-entry-name" placeholder="条目名（可选）" data-field="producerEntryName">
        <label class="checkbox-label">
            <input type="checkbox" data-field="producerLj" checked>
            <span>日文文本</span>
        </label>
        <button type="button" class="btn-remove" onclick="removeProducerItem(${itemId})">×</button>
    `;
    list.appendChild(item);
    item.querySelector('[data-field="producerName"]').value = producer.name || '';
    item.querySelector('[data-field="producerEntryName"]').value = producer.entryName || '';
    item.querySelector('[data-field="producerLj"]').checked = producer.lj !== undefined ? !!producer.lj : true;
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
        const entryName = item.querySelector('[data-field="producerEntryName"]')?.value.trim() || '';
        const lj = item.querySelector('[data-field="producerLj"]')?.checked || false;
        producers.push({ name, entryName, lj });
    });
    return producers;
}

function initExtraSectionsList() {
    const list = document.getElementById('extraSectionsList');
    if (list) list.innerHTML = '';
}

function addExtraSectionItem(section = {}) {
    const list = document.getElementById('extraSectionsList');
    if (!list) return;
    const itemId = extraSectionItemId++;
    const item = document.createElement('div');
    item.className = 'extra-section-item';
    item.draggable = true;
    item.dataset.itemId = itemId;
    item.innerHTML = `
        <div class="extra-section-header">
            <span class="drag-handle">☰</span>
            <input type="text" class="extra-section-title" placeholder="章节标题（如：相关成就）" data-field="sectionTitle">
            <select class="extra-section-position" data-field="sectionPosition">
                <option value="afterSong">歌曲后、歌词前（默认）</option>
                <option value="afterLead">导语后、歌曲前</option>
                <option value="afterLyrics">歌词后、注释与外部链接前</option>
                <option value="afterReferences">注释与外部链接后</option>
            </select>
            <button type="button" class="btn-remove" onclick="removeExtraSectionItem(${itemId})">×</button>
        </div>
        <textarea class="extra-section-content" rows="4" placeholder="章节内容（支持任意 wikitext）" data-field="sectionContent"></textarea>
    `;
    list.appendChild(item);
    item.querySelector('[data-field="sectionTitle"]').value = section.title || '';
    item.querySelector('[data-field="sectionContent"]').value = section.content || '';
    item.querySelector('[data-field="sectionPosition"]').value = section.position || 'afterSong';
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
            description: '表格左侧标签单元格的背景颜色（CSS 颜色值），模板默认 #66cdaa。设置 lbgcolor 而未设置 ltcolor 时，模板会通过 autocolor 自动计算合适的文字颜色。'
        },
        {
            key: 'ltcolor',
            label: 'ltcolor（左侧标签文字颜色）',
            type: 'text',
            placeholder: '如：#052439',
            description: '左侧标签单元格的文字颜色；未设置时若填写了 lbgcolor 则由模板根据 lbgcolor 自动取色，否则默认 white。'
        },
        {
            key: 'rbdcolor',
            label: 'rbdcolor（右侧单元格边框颜色）',
            type: 'text',
            placeholder: '如：#717171',
            description: '右侧内容单元格的边框颜色（CSS 颜色值）；未设置时默认取 lbgcolor 的值。'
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
            description: '版权/授权声明开关（小写别名 ldc 等价，二选一填写即可）。yes/y/Y/YES/Yes/1 输出默认版权声明；PD 或 CC0 输出公有领域/CC0 声明；Authorized 或 授权 输出作者授权声明，并配合 author、授权信息、anchor 使用。'
        },
        {
            key: 'author',
            label: 'author（作者名）',
            type: 'text',
            placeholder: '作者名',
            description: '作者名称，仅在 LDC=Authorized 或 LDC=授权 时用于生成作者授权声明。'
        },
        {
            key: 'anchor',
            label: 'anchor（授权信息章节锚点）',
            type: 'text',
            placeholder: '授权信息章节锚点',
            description: '授权信息章节锚点；当 LDC=Authorized/授权 且未填写“授权信息”时，模板默认链接到 {{TALKPAGENAME}}#anchor。'
        },
        {
            key: '授权信息',
            label: '授权信息（授权说明或链接）',
            type: 'text',
            placeholder: '授权信息链接或说明',
            description: '自定义授权信息（链接或说明），仅在 LDC=Authorized 或 LDC=授权 时使用；未填写时模板默认使用 {{TALKPAGENAME}}#anchor。'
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
            description: '工具选项（非模板原文参数）：控制 Songbox Introduction 中歌姬的写法。group/list 生成 |groupN = 演唱 与 |listN = 歌姬（默认）；param 生成单独一行 |演唱 = 歌姬。'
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
            description: '工具选项（非模板原文参数）：控制制作人员一览是否用 Hide 模板折叠。auto 在超过5位不同制作人员时折叠（默认）；never 从不折叠；always 始终折叠。'
        },
        {
            key: '__custom__',
            label: '自定义参数（自行填写参数名）',
            type: 'text',
            placeholder: '请输入参数值',
            description: '模板会把未列入样式/LDC 保留项的参数按“左侧参数名、右侧参数值”渲染为一行（例如 演唱 = [[v flower]]）。可在此添加任意自定义参数；自定义参数名不能以 __ 开头。'
        }
    ],
    lyrics: [
        {
            key: 'width',
            label: 'width（容器宽度）',
            type: 'text',
            placeholder: '如：100% 或 800px',
            description: 'Module:Lyrics：设置歌词外层 div（.Lyrics）的 CSS width，例如 100% 或 800px。'
        },
        {
            key: 'llang',
            label: 'llang（原文语言标签）',
            type: 'text',
            placeholder: 'ja（默认 ja）',
            description: 'Module:Lyrics：原文语言标签，默认 ja；模板用 Module:Lang 按该标签包裹每行原文。详见 Help:语言标签。'
        },
        {
            key: 'rlang',
            label: 'rlang（译文语言标签）',
            type: 'text',
            placeholder: 'zh（默认 zh）',
            description: 'Module:Lyrics：译文语言标签，默认 zh；用于包裹译文行。'
        },
        {
            key: 'lstyle',
            label: 'lstyle（原文样式）',
            type: 'text',
            placeholder: '如：color:#A8C180',
            description: 'Module:Lyrics：原文歌词单元格的 CSS 样式（例如 color:#A8C180）；在 LyricsKai/colors 中也作为 charaBlock 合唱色块的颜色来源（取其中的 color 属性）。'
        },
        {
            key: 'rstyle',
            label: 'rstyle（译文样式）',
            type: 'text',
            placeholder: '如：color:#A8C180',
            description: 'Module:Lyrics：译文歌词单元格的 CSS 样式。'
        },
        {
            key: 'containerstyle',
            label: 'containerstyle（容器样式）',
            type: 'text',
            placeholder: '如：background:#e4f2e6;color:#a1bd8c',
            description: 'Module:Lyrics：整个歌词容器 div 的附加 CSS 样式（写入容器 style）。'
        },
        {
            key: 'hasRuby',
            label: 'hasRuby（声明含 ruby 注音）',
            type: 'select',
            defaultValue: '1',
            options: [
                { value: '1', label: '1（启用）' }
            ],
            description: 'Module:Lyrics：任意非空值会给歌词容器添加 Lyrics-has-ruby 类；否则模板根据原文是否包含 <ruby> 自动判断。此处添加后默认输出 1。'
        },
        {
            key: 'override',
            label: 'override（抑制默认版权提示）',
            type: 'select',
            defaultValue: '1',
            options: [
                { value: '1', label: '1（抑制默认版权提示）' }
            ],
            description: 'Module:Lyrics：值为 1 时跳过默认版权提示；若同时设置了 LDC=1 且 override=1，模板会提示“不必要使用override参数”。'
        },
        {
            key: 'templatestyles',
            label: 'templatestyles（自定义模板样式）',
            type: 'text',
            placeholder: '<templatestyles src="path/to/styles.css" />',
            description: 'Template:LyricsKai/hover 文档：指定自定义 TemplateStyles，格式为 <templatestyles src="path/to/your/styles.css" />；LyricsKai/hover 其它参数与 LyricsKai 相同。'
        },
        {
            key: 'colors',
            label: 'colors（角色颜色）',
            type: 'text',
            placeholder: '如：red; blue; #666 或 lg(left, red, blue)',
            description: 'Template:LyricsKai/colors 文档：所有角色的颜色，用半角分号 ; 分隔，最多支持99个。除普通颜色值外还支持 lg() 线性渐变、rg() 径向渐变、rlg() 重复线性渐变、rrg() 重复径向渐变、co() 交替颜色、rb() 纵向排列色，并可用 颜色=别名 设置别名。'
        },
        {
            key: 'charas',
            label: 'charas（角色名）',
            type: 'text',
            placeholder: '如：初音未来；镜音铃',
            description: 'Template:LyricsKai/colors 文档：所有角色的名字，用全角分号 ； 分隔，与 colors 一一对应，用于悬停/移动端提示角色名；可额外多写一个名字作为全局颜色提示文字；支持括号消歧义、(@nolink)、(@link:链接) 控制 charaBlock 自动链接。'
        },
        {
            key: 'traColors',
            label: 'traColors（译文颜色解析）',
            type: 'select',
            defaultValue: 'on',
            options: [
                { value: 'on', label: 'on（启用）' }
            ],
            description: 'Template:LyricsKai/colors 文档：为 on 时启用 translated 参数（翻译栏）中的颜色标记解析。'
        },
        {
            key: 'charaBlock',
            label: 'charaBlock（角色颜色提示块）',
            type: 'select',
            defaultValue: 'on',
            options: [
                { value: 'on', label: 'on（启用）' }
            ],
            description: 'Template:LyricsKai/colors 文档：为 on 时在歌词栏上方生成一组类似 {{charaBlock}} 的角色颜色提示。'
        },
        {
            key: 'chorusName',
            label: 'chorusName（合唱提示框文字）',
            type: 'text',
            placeholder: '如：全员合唱',
            description: 'Template:LyricsKai/colors 文档：合唱提示框（NoTitlebox）的显示文字；默认“合唱”，若设置了 chorusName 则必定使用该值（优先级高于 charas 中额外写的全局文字）。'
        },
        {
            key: 'groupName',
            label: 'groupName（合唱色块文字）',
            type: 'text',
            placeholder: '如：合唱',
            description: 'Template:LyricsKai/colors 文档：charaBlock 中“合唱”色块的显示文字；优先级为 groupName > charas 全局文字 > 默认“合唱”；可添加样式但不能使用链接。'
        },
        {
            key: '__photransButton',
            label: '输出选项：歌词前输出 {{Photrans/button}}',
            type: 'select',
            defaultValue: '1',
            options: [
                { value: '1', label: '启用' }
            ],
            description: '工具选项（非模板原文参数）：添加后在 LyricsKai 模板前输出 {{Photrans/button}} 按钮，可配合歌词中的行内 {{Photrans|汉字|假名}} 使用。'
        },
        {
            key: '__custom__',
            label: '自定义参数（自行填写参数名）',
            type: 'text',
            placeholder: '请输入参数值',
            description: '用于补充模板中未列出的任意参数；每添加一项会生成一行 |参数名=参数值。自定义参数名不能以 __ 开头。'
        }
    ]
};

let advancedParamItemId = 0;
const advancedParamState = { intro: [], lyrics: [] };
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

function renderAdvancedParamsList(cardType) {
    const listId = cardType === 'intro' ? 'introAdvancedParamsList' : 'lyricsAdvancedParamsList';
    const list = document.getElementById(listId);
    if (!list) return;
    list.innerHTML = '';
    (advancedParamState[cardType] || []).forEach(item => {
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
    getAdvancedParamCatalog(cardType).forEach(entry => {
        const opt = document.createElement('option');
        opt.value = entry.key;
        opt.textContent = entry.label;
        select.appendChild(opt);
    });
    const customKeyInput = document.getElementById('advancedParamCustomKey');
    customKeyInput.value = '';
    if (itemId !== undefined) {
        const item = (advancedParamState[cardType] || []).find(i => String(i.id) === String(itemId));
        if (item) {
            const entry = getAdvancedParamEntry(cardType, item.key);
            if (entry && entry.key !== '__custom__') {
                select.value = entry.key;
                handleAdvancedParamSelectChange(item.value);
            } else {
                select.value = '__custom__';
                customKeyInput.value = item.key;
                handleAdvancedParamSelectChange(item.value);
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
}

function saveFormData() {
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
        additionalCategories: getAdditionalCategoriesData(),
        introAdvancedParams: getAdvancedParamsData('intro'),
        lyricsAdvancedParams: getAdvancedParamsData('lyrics')
    };

    document.querySelectorAll('input[type="text"], input[type="date"], input[type="color"], input[type="range"], textarea').forEach(input => {
        if (!input.id) return;
        formData.inputs[input.id] = input.value;
    });

    document.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
        if (!checkbox.id) return;
        formData.checkboxes[checkbox.id] = checkbox.checked;
    });

    document.querySelectorAll('select').forEach(select => {
        if (!select.id) return;
        formData.selects[select.id] = select.value;
    });

    document.querySelectorAll('input[type="radio"]').forEach(radio => {
        if (radio.checked) {
            formData.inputs[radio.name] = radio.value;
        }
    });

    localStorage.setItem('vocaScribeFormData', JSON.stringify(formData));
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
            if (id === 'imageCreatorType') {
                document.querySelectorAll('input[name="imageCreatorType"]').forEach(radio => {
                    radio.checked = radio.value === value;
                });
                return;
            }
            const element = document.getElementById(id);
            if (element && element.type !== 'radio') {
                element.value = value;
            }
        });

        Object.entries(formData.checkboxes || {}).forEach(([id, checked]) => {
            if (!id) return;
            const element = document.getElementById(id);
            if (element) {
                element.checked = checked;
            }
        });

        Object.entries(formData.selects || {}).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) {
                element.value = value;
            }
        });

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
let formLayoutFocusOutBound = false;

function getFormColumnCount(containerWidth) {
    if (window.innerWidth < 1200) return 1;
    const minColumnWidth = 390;
    const gap = 20;
    if (containerWidth >= minColumnWidth * 3 + gap * 2) return 3;
    if (containerWidth >= minColumnWidth * 2 + gap) return 2;
    return 1;
}

function isFormTextEditingFocused() {
    const active = document.activeElement;
    if (!active) return false;
    if (active.isContentEditable) return true;
    const tag = active.tagName;
    if (tag === 'TEXTAREA') return true;
    if (tag === 'INPUT') {
        const type = (active.type || 'text').toLowerCase();
        return ['text', 'search', 'email', 'url', 'tel', 'password', 'number', 'date', 'time', 'datetime-local', 'month', 'week'].includes(type);
    }
    return false;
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

function layoutFormColumns() {
    formLayoutFrame = null;
    if (!formColumnsContainer || formSectionElements.length === 0) return;
    if (isFormTextEditingFocused()) return;
    const containerWidth = formColumnsContainer.clientWidth;
    if (!containerWidth) return;
    const columnCount = getFormColumnCount(containerWidth);
    const existingColumns = [...formColumnsContainer.querySelectorAll(':scope > .form-column')];
    const allSectionsInColumns = existingColumns.length > 0 &&
        formSectionElements.every(section => existingColumns.includes(section.parentElement));

    // 单列布局形成后不再重建 DOM，避免移动聚焦中的输入框导致移动端键盘收起
    if (columnCount === 1 && existingColumns.length === 1 && allSectionsInColumns) {
        formColumnsContainer.style.gridTemplateColumns = 'minmax(0, 1fr)';
        return;
    }

    const structuralRebuildNeeded = existingColumns.length !== columnCount ||
        !allSectionsInColumns ||
        existingColumns.some(column => [...column.children].some(child => !child.classList.contains('form-section')));

    if (!structuralRebuildNeeded) {
        // 列数未变化时仅按实际高度重新计算归属；若布局一致则完全不动 DOM
        const heights = formSectionElements.map(section => section.getBoundingClientRect().height);
        const assignments = getGreedyColumnAssignments(heights, columnCount, 20);
        const expectedOrder = existingColumns.map(() => []);
        formSectionElements.forEach((section, index) => expectedOrder[assignments[index]].push(section));
        const orderUnchanged = existingColumns.every((column, index) => {
            const currentSections = [...column.children].filter(child => child.classList.contains('form-section'));
            return currentSections.length === expectedOrder[index].length &&
                currentSections.every((section, i) => section === expectedOrder[index][i]);
        });
        if (orderUnchanged) return;
        existingColumns.forEach((column, index) => {
            expectedOrder[index].forEach(section => column.appendChild(section));
        });
        return;
    }

    formColumnsContainer.style.gridTemplateColumns = `repeat(${columnCount}, minmax(0, 1fr))`;
    const formActions = formColumnsContainer.querySelector(':scope > .form-actions');
    if (formActions) formActions.remove();

    const columns = [];
    for (let i = 0; i < columnCount; i++) {
        const column = document.createElement('div');
        column.className = 'form-column';
        column.dataset.columnIndex = String(i);
        columns.push(column);
    }
    formColumnsContainer.replaceChildren(...columns);

    if (columnCount === 1) {
        columns[0].append(...formSectionElements);
    } else {
        // 先在目标列宽下测量每张卡片高度，再按当前最短列依次分配，实现动态平衡
        formSectionElements.forEach(section => columns[0].appendChild(section));
        const heights = formSectionElements.map(section => section.getBoundingClientRect().height);
        const assignments = getGreedyColumnAssignments(heights, columnCount, 20);
        formSectionElements.forEach((section, index) => {
            columns[assignments[index]].appendChild(section);
        });
    }

    if (formActions) formColumnsContainer.appendChild(formActions);
}

function scheduleFormLayout() {
    if (isFormTextEditingFocused()) return;
    if (formLayoutFrame !== null) return;
    formLayoutFrame = requestAnimationFrame(layoutFormColumns);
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
    layoutFormColumns();
    window.addEventListener('resize', scheduleFormLayout);
    if (!formLayoutFocusOutBound) {
        document.addEventListener('focusout', function () {
            scheduleFormLayout();
        });
        formLayoutFocusOutBound = true;
    }
    if (typeof ResizeObserver !== 'undefined') {
        formLayoutResizeObserver = new ResizeObserver(function () {
            scheduleFormLayout();
        });
        formSectionElements.forEach(section => formLayoutResizeObserver.observe(section));
    }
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
    initAdditionalCategoriesList();
    initStaffList();
    initDatePickers();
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
    copyOutputBtn.addEventListener('click', function() {
        // 强制保存一次表单
        saveFormData();
        copyToClipboard(output.value);
    });
    clearBtn.addEventListener('click', clearForm);
    saveBtn.addEventListener('click', function() {
        saveFormData();
        showToast('表单已暂存');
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
        if (!document.getElementById('isAlbumSong').checked) {
            mvGroup.style.display = 'block';
        }
        
        const mvOriginalIdInput = mvGroup.querySelector('[data-is-original="true"]');
        if (mvOriginalIdInput) {
            if (hasBilibili) {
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
    
    if (hasBilibili && mvOriginalIdInput) {
        mvOriginalIdInput.value = bbId;
    }
}

function toggleSongLanguageOther() {
    const songLanguage = document.getElementById('songLanguage').value;
    const otherGroup = document.getElementById('songLanguageOtherGroup');
    
    if (otherGroup) {
        otherGroup.style.display = songLanguage === '其它' ? 'block' : 'none';
    }
    
    toggleChineseSongHint();
}

function toggleEnglishNameField() {
    const group = document.getElementById('songNameEnglishGroup');
    if (!group) return;
    const value = document.getElementById('songNameOriginal')?.value || '';
    const hasNonEnglishHalfWidth = /[^\x00-\x7F]/.test(value);
    group.style.display = hasNonEnglishHalfWidth ? 'block' : 'none';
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
    const songType = document.getElementById('songType').value;
    const otherGroup = document.getElementById('songTypeOtherGroup');
    
    if (otherGroup) {
        otherGroup.style.display = songType === '其它' ? 'block' : 'none';
    }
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

function toggleLyricsLanguage() {
    const isChecked = document.getElementById('lyricsNotJapanese').checked;
    const furiganaLabel = document.getElementById('furiganaLabel');
    const useFurigana = document.getElementById('useFurigana');
    
    if (furiganaLabel) {
        furiganaLabel.style.display = isChecked ? 'none' : 'inline-flex';
    }
    if (isChecked && useFurigana) {
        useFurigana.checked = false;
    }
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
        
        const version = isOriginal ? '原曲' : (versionInput ? versionInput.value.trim() : '');
        const id = idInput ? idInput.value.trim() : '';
        mvData.push({ version, id, isOriginal });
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
                    <input type="text" class="other-submission-final-view" data-field="final-view" placeholder="最终播放数">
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
        submissions.push({
            platform,
            id,
            date,
            version,
            deleted,
            finalView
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
        <input type="text" class="staff-role-other" placeholder="输入职位" data-field="roleOther" style="display: none; width: 100px;">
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
    const n = num.toString().replace(/[^\d]/g, '');
    if (!n) return num;
    return parseInt(n).toLocaleString();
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

function toggleImageCreatorType() {
    const illustratorGroup = document.getElementById('illustratorGroup');
    const animatorGroup = document.getElementById('animatorGroup');
    const selectedType = document.querySelector('input[name="imageCreatorType"]:checked').value;
    
    if (selectedType === 'illustrator') {
        illustratorGroup.style.display = 'block';
        animatorGroup.style.display = 'none';
    } else {
        illustratorGroup.style.display = 'none';
        animatorGroup.style.display = 'block';
    }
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

function toggleOtherNationality() {
    const nationality = document.getElementById('producerNationality').value;
    const otherGroup = document.getElementById('otherNationalityGroup');
    
    if (nationality === '其它') {
        otherGroup.style.display = 'block';
    } else {
        otherGroup.style.display = 'none';
    }
}

function toggleVocaloidCollection() {
    const checkbox = document.getElementById('participateVocaloidCollection');
    const options = document.getElementById('vocaloidCollectionOptions');
    
    options.style.display = checkbox.checked ? 'block' : 'none';
}

function syncFormUI() {
    toggleEnglishNameField();
    toggleCustomColor();
    togglePostTextCredit();
    toggleImageCreatorType();
    toggleSongLanguageOther();
    toggleSongTypeOther();
    toggleOtherNationality();
    toggleVocaloidCollection();
    toggleTranslatorUser();
    toggleLyricsLanguage();
    togglePlatformInputs();
    toggleAlbumSongMode();
    ['nnd', 'bb', 'yt'].forEach(platform => toggleDeletedFinalView(platform));
    toggleAlbumReleaseDate();
    updateLyricsLineCount();
}

function updateLyricsLineCount() {
    const original = document.getElementById('lyricsOriginal').value;
    const translated = document.getElementById('lyricsTranslated').value;
    
    const originalLines = original.trim() ? original.trim().split('\n').length : 0;
    const translatedLines = translated.trim() ? translated.trim().split('\n').length : 0;
    
    const originalCountEl = document.getElementById('originalLineCount');
    const translatedCountEl = document.getElementById('translatedLineCount');
    const warningBox = document.getElementById('lyricsLineWarning');
    const warningText = document.getElementById('lyricsLineWarningText');
    
    originalCountEl.textContent = originalLines > 0 ? `(${originalLines}行)` : '';
    translatedCountEl.textContent = translatedLines > 0 ? `(${translatedLines}行)` : '';
    
    if (originalLines > 0 && translatedLines > 0 && originalLines !== translatedLines) {
        originalCountEl.classList.add('error');
        translatedCountEl.classList.add('error');
        warningBox.style.display = 'flex';
        warningText.textContent = `原文与译文行数不一致：原文${originalLines}行，译文${translatedLines}行`;
    } else {
        originalCountEl.classList.remove('error');
        translatedCountEl.classList.remove('error');
        warningBox.style.display = 'none';
    }
}

function getFormValue(id) {
    const element = document.getElementById(id);
    return element ? element.value.trim() : '';
}

function getCheckboxValue(id) {
    const element = document.getElementById(id);
    return element ? element.checked : false;
}

function applyLjTemplate(text, shouldApply) {
    if (!text) return '';
    return shouldApply ? `{{lj|${text}}}` : text;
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
    const imageCreatorType = document.querySelector('input[name="imageCreatorType"]:checked').value;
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
    const lyricsOriginal = getFormValue('lyricsOriginal');
    const lyricsTranslated = getFormValue('lyricsTranslated');
    const lyricsTemplate = getFormValue('lyricsTemplate') || 'LyricsKai';
    const lyricsAdvancedParams = getAdvancedParamsData('lyrics');
    const lyricsTemplateParams = lyricsAdvancedParams.filter(param => !param.key.startsWith('__'));
    const outputPhotransButton = getAdvancedParamValue('lyrics', '__photransButton', '') === '1';
    const useFurigana = getCheckboxValue('useFurigana');
    const mvData = getMvData().filter(mv => mv.id);

    const participateVocaloidCollection = getCheckboxValue('participateVocaloidCollection');
    const vocaloidCollectionSeason = getFormValue('vocaloidCollectionSeason');
    const vocaloidCollectionRank = getFormValue('vocaloidCollectionRank');
    const humanVersion = getFormValue('humanVersion');
    const extraIntro = getFormValue('extraIntro');

    const additionalTemplates = getAdditionalTemplatesData();
    const additionalCategories = getAdditionalCategoriesData();

    const songNameOriginalLj = getCheckboxValue('songNameOriginalLj');
    const producerNameLj = getCheckboxValue('producerNameLj');
    
    const producerItems = [];
    if (producerName) {
        producerItems.push({ name: producerName, entryName: producerEntryName, lj: producerNameLj });
    }
    getProducerData().forEach(producer => producerItems.push(producer));
    const producerLinks = producerItems.map(producer => formatProducerLink(producer.name, producer.entryName, producer.lj)).filter(Boolean);
    const producerLink = producerLinks.join('&');
    const producerDisplayLink = producerLinks.join('与');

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

    let wikiText = '';

    if (songNameOriginalLj) {
        wikiText += `{{标题替换|{{lj|${songNameOriginal}}}}}\n`;
    }

    const allEngines = vocalistData.map(v => v.engine).filter(e => e);
    const uniqueEngines = [...new Set(allEngines.join('、').split(/[、,，]/).map(e => e.trim()).filter(e => e))];
    const engineParts = uniqueEngines;
    const engineParam = engineParts.join('|');
    
    let rankParams = '';
    if (nrank) rankParams += `|nrank=${nrank}`;
    if (brank) rankParams += `|brank=${brank}`;
    if (yrank) rankParams += `|yrank=${yrank}`;
    
    if (nrank || brank || yrank) {
        wikiText += `{{虚拟歌手歌曲荣誉题头|${engineParam}${rankParams}}}\n`;
    }

    wikiText += `{{VOCALOID_Songbox\n`;
    
    if (imageName) {
        wikiText += `|image = ${imageName}\n`;
    }

    let imageInfo = '';
    if (imageCreatorType === 'illustrator' && illustratorName) {
        const formattedIllustrator = applyLjTemplate(illustratorName, illustratorNameLj);
        imageInfo = `Illustration by ${formattedIllustrator}`;
    } else if (imageCreatorType === 'animator' && animatorName) {
        const formattedAnimator = applyLjTemplate(animatorName, animatorNameLj);
        imageInfo = `Movie by ${formattedAnimator}`;
    }
    if (imageInfo) {
        wikiText += `|图片信息 = ${imageInfo}\n`;
    }

    if (customColor) {
        wikiText += `|颜色 = ${customColor}\n`;
    }

    const vocalistNamesSongboxDisplay = formatVocalistNamesSongboxDisplay(vocalistData);
    const vocalistNamesIntroDisplay = formatVocalistNamesDisplay(vocalistData);
    wikiText += `|演唱 = ${vocalistNamesSongboxDisplay}\n`;

    let songNameDisplay = applyLjTemplate(songNameOriginal, songNameOriginalLj);
    if (songNameEnglish) {
        songNameDisplay += `<br>${songNameEnglish}`;
    }
    if (songNameTranslated) {
        songNameDisplay += `<br>${songNameTranslated}`;
    }
    wikiText += `|歌曲名称 = ${songNameDisplay}\n`;

    wikiText += `|P主 = ${producerLink}\n`;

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
        wikiText += `|投稿时间 = ${unifiedPostTimeISO}\n`;
    }

    if (useNiconico && nndId && !nndDeleted) {
        wikiText += `|nnd_id = ${nndId}\n`;
    }
    if (useNiconico && nndDate && !useUnifiedPostTime && !nndDeleted) {
        wikiText += `|nnd_date = ${nndDateISO}\n`;
    }

    if (useBilibili && bbId && !bbDeleted) {
        wikiText += `|bb_id = ${bbId}\n`;
    }
    if (useBilibili && bbDate && !useUnifiedPostTime && !bbDeleted) {
        wikiText += `|bb_date = ${bbDateISO}\n`;
    }

    if (useYouTube && ytId && !ytDeleted) {
        wikiText += `|yt_id = ${ytId}\n`;
    }
    if (useYouTube && ytDate && !useUnifiedPostTime && !ytDeleted) {
        wikiText += `|yt_date = ${ytDateISO}\n`;
    }

    if (useNiconico && nndId && nndDeleted) {
        let card = `{{VOCALOID Songbox/card|nnd|${nndId}|${nndDateISO}`;
        if (nndFinalView) {
            card += `|再生=${formatNumberWithCommas(nndFinalView)}|class=deleted`;
        } else {
            card += `|class=deleted`;
        }
        card += `}}`;
        postCards.push(card);
    }

    if (useBilibili && bbId && bbDeleted) {
        let card = `{{VOCALOID Songbox/card|bb|${bbId}|${bbDateISO}`;
        if (bbFinalView) {
            card += `|再生=${formatNumberWithCommas(bbFinalView)}|class=deleted`;
        } else {
            card += `|class=deleted`;
        }
        card += `}}`;
        postCards.push(card);
    }

    if (useYouTube && ytId && ytDeleted) {
        let card = `{{VOCALOID Songbox/card|yt|${ytId}|${ytDateISO}`;
        if (ytFinalView) {
            card += `|再生=${formatNumberWithCommas(ytFinalView)}|class=deleted`;
        } else {
            card += `|class=deleted`;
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
            card += `|再生=${formatNumberWithCommas(submission.finalView)}`;
        }
        if (submission.deleted) {
            card += `|class=deleted`;
        }
        card += `}}`;
        postCards.push(card);
    });

    if (postCards.length > 0) {
        wikiText += `|投稿 = ${postCards.join('')}\n`;
    }

    if (isAlbumSong && albumName) {
        let allAlbums = [{ name: albumName, lj: albumNameLj }];
        if (otherAlbums && otherAlbums.length > 0) {
            allAlbums = allAlbums.concat(otherAlbums);
        }
        
        const albumParam = formatAlbumList(allAlbums);
        wikiText += `|收录专辑 = ${albumParam}\n`;
    }

    wikiText += `}}\n`;

    if (postTextOriginal || postTextTranslated) {
        let formattedPostTextOriginal;
        if (postTextIsMultiline && postTextOriginalLj) {
            formattedPostTextOriginal = `{{ljd|${postTextOriginal}}}`;
        } else {
            formattedPostTextOriginal = applyLjTemplate(postTextOriginal, postTextOriginalLj);
        }
        let postTextCredit;
        if (postTextCreditType === 'producerLj') {
            postTextCredit = `{{lj|${producerName}}}投稿文`;
        } else if (postTextCreditType === 'plain') {
            postTextCredit = '投稿文';
        } else if (postTextCreditType === 'custom') {
            postTextCredit = postTextCreditCustom || `${producerName}投稿文`;
        } else {
            postTextCredit = `${producerName}投稿文`;
        }
        wikiText += `{{Cquote|${formattedPostTextOriginal}`;
        if (postTextTranslated) {
            wikiText += `\n----\n${postTextTranslated}`;
        }
        wikiText += `|${postTextCredit}}}\n`;
    }

    wikiText += `\n《'''${applyLjTemplate(songNameOriginal, songNameOriginalLj)}'''》`;
    if (songNameTranslated) {
        wikiText += `（${songNameTranslated}）`;
    }

    // 简介中通常不体现 New Type 引擎，仅保留简介中的“初音未来 NT”歌姬名写法
    const introEngineParts = engineParts.filter(e => !isNewTypeEngine(e));
    const engineDisplay = introEngineParts.map(e => `[[${e}]]`).join('和');

    if (isAlbumSong) {
        // 专辑曲模式：《'''歌名'''》是[[P主]]于发行日期发售的专辑《'''专辑名'''》的收录曲目，由[[歌姬]]演唱。
        const albumDisplay = applyLjTemplate(albumName, albumNameLj);
        wikiText += `是${producerDisplayLink}于${albumReleaseDate}发售的${engineDisplay}专辑《'''${albumDisplay}'''》的收录曲目，由${vocalistNamesIntroDisplay}演唱。`;
        
        if (otherAlbums && otherAlbums.length > 0) {
            const otherAlbumsText = formatAlbumList(otherAlbums);
            wikiText += `也被收录于专辑${otherAlbumsText}中。`;
        }
        wikiText += '\n';
    } else {
            // 非专辑曲模式
            wikiText += `是${producerDisplayLink}`;

            const postDates = [];
            const postSites = [];
            
            if (useNiconico && nndId) {
                postDates.push({ date: nndDate, site: 'niconico' });
                postSites.push('niconico');
            }
            if (useYouTube && ytId) {
                postDates.push({ date: ytDate, site: 'YouTube' });
                postSites.push('YouTube');
            }
            if (useBilibili && bbId) {
                postDates.push({ date: bbDate, site: 'bilibili' });
                postSites.push('bilibili');
            }

            if (postDates.length > 0) {
                if (useUnifiedPostTime) {
                    wikiText += `于${unifiedPostTime}投稿至[[${postSites.join(']]、[[')}]]的`;
                } else {
                    if (postDates[0].date) {
                        wikiText += `于`;
                    }
                    postDates.forEach((item, index) => {
                        if (index > 0) wikiText += '、';
                        wikiText += item.date ? `${item.date}投稿至[[${item.site}]]` : `投稿至[[${item.site}]]`;
                    });
                    wikiText += '的';
                }
            } else {
                wikiText += `投稿的`;
            }

            wikiText += `${engineDisplay}${songLanguage}${songType}歌曲，由${vocalistNamesIntroDisplay}演唱`;

        if (albumName) {
            let allAlbums = [{ name: albumName, lj: albumNameLj }];
            if (otherAlbums && otherAlbums.length > 0) {
                allAlbums = allAlbums.concat(otherAlbums);
            }
            const albumText = formatAlbumList(allAlbums);
            wikiText += `，并被收录于${albumText}中`;
        }
        wikiText += `。\n`;
    }

    if (extraIntro) {
        const extraIntroParagraphs = extraIntro.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
        if (extraIntroParagraphs.length > 0) {
            wikiText += `\n${extraIntroParagraphs.join('\n\n')}\n`;
        }
    }

    if (participateVocaloidCollection && vocaloidCollectionSeason) {
        wikiText += `\n本曲参与了[[The VOCALOID Collection|${applyLjTemplate('ボカコレ' + vocaloidCollectionSeason, true)}]]活动`;
        if (vocaloidCollectionRank) {
            wikiText += `并获得${vocaloidCollectionRank}`;
        }
        wikiText += `。\n`;
    }

    if (humanVersion) {
        wikiText += `\n另有由${humanVersion}演唱的人声本家。\n`;
    }

    wikiText += formatExtraSections(extraSections, 'afterLead');

    wikiText += `\n== 歌曲 ==\n`;

    if (staffData.length > 0) {
        const staffMap = {};
        staffData.forEach(staff => {
            if (!staffMap[staff.name]) {
                staffMap[staff.name] = {
                    roles: [],
                    lj: staff.lj
                };
            }
            staffMap[staff.name].roles.push(staff.role);
            staffMap[staff.name].lj = staffMap[staff.name].lj || staff.lj;
        });

        const uniqueStaffCount = Object.keys(staffMap).length;
        const useHideTemplate = introHideMode === 'always' ? true : (introHideMode === 'never' ? false : uniqueStaffCount > 5);

        let staffContent = `{{VOCALOID Songbox Introduction\n`;
        introTemplateParams.forEach(param => {
            staffContent += `|${param.key} = ${param.value}\n`;
        });
        
        let groupNum = 1;
        for (const [name, data] of Object.entries(staffMap)) {
            const roleDisplay = data.roles.join('<br>');
            const nameDisplay = applyLjTemplate(name, data.lj);
            staffContent += `|group${groupNum} = ${roleDisplay}\n`;
            staffContent += `|list${groupNum} = ${nameDisplay}\n`;
            groupNum++;
        }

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
                    wikiText += `{{BilibiliVideo|id=${mv.id}}}\n`;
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
                wikiText += `{{music163|id=${music163Id}}}\n`;
            }
        }
    } else {
        // 普通模式
        if (useBilibili && bbId) {
            wikiText += `{{BilibiliVideo|id=${bbId}}}\n`;
            
            const otherMvVersions = mvData.filter(mv => !mv.isOriginal);
            if (otherMvVersions.length > 0) {
                wikiText += `\n`;
                otherMvVersions.forEach((mv, index) => {
                    wikiText += `; ${mv.version}\n`;
                    wikiText += `{{BilibiliVideo|id=${mv.id}}}\n`;
                });
            }
            wikiText += `\n`;
        } else if (mvData.length > 0) {
            mvData.forEach((mv, index) => {
                if (mvData.length > 1 || !mv.isOriginal) {
                    wikiText += `; ${mv.version}\n`;
                }
                wikiText += `{{BilibiliVideo|id=${mv.id}}}\n`;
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

    if (outputPhotransButton) {
        wikiText += `{{Photrans/button}}\n`;
    }

    wikiText += `{{${lyricsTemplate}\n`;

    lyricsTemplateParams.forEach(param => {
        wikiText += `|${param.key}=${param.value}\n`;
    });
    
    wikiText += `|original=\n`;
    if (lyricsOriginal) {
        if (useFurigana) {
            wikiText += `{{振假名|template=Photrans\n`;
            wikiText += `|${lyricsOriginal}\n`;
            wikiText += `}}\n`;
        } else {
            wikiText += `${lyricsOriginal}\n`;
        }
    }
    wikiText += `|translated=\n`;
    if (lyricsTranslated) {
        wikiText += `${lyricsTranslated}\n`;
    }
    wikiText += `}}\n`;

    wikiText += formatExtraSections(extraSections, 'afterLyrics');

    wikiText += `\n== 注释与外部链接 ==\n`;
    wikiText += `<references/>\n`;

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

        initProducerList();
        initExtraSectionsList();
        initAdditionalTemplatesList();
        initAdditionalCategoriesList();
        loadAdvancedParams('intro', []);
        loadAdvancedParams('lyrics', []);
        initStaffList();
        initMvList();
        initVocalistList();
        initOtherSubmissionsList();
        document.getElementById('otherAlbumsList').innerHTML = '';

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
