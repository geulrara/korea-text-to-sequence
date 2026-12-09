figma.showUI(__html__, {
  width: 360,
  height: 680,
  themeColors: true,
  title: 'Korea Text to Sequence'
});

const SEQUENCES = {
  ganada: ['가','나','다','라','마','바','사','아','자','차','카','타','파','하'],
  consonants: ['ㄱ','ㄴ','ㄷ','ㄹ','ㅁ','ㅂ','ㅅ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'],
  'vowels-basic': ['ㅏ','ㅑ','ㅓ','ㅕ','ㅗ','ㅛ','ㅜ','ㅠ','ㅡ','ㅣ'],
  'vowels-all': ['ㅏ','ㅐ','ㅑ','ㅒ','ㅓ','ㅔ','ㅕ','ㅖ','ㅗ','ㅘ','ㅙ','ㅚ','ㅛ','ㅜ','ㅝ','ㅞ','ㅟ','ㅠ','ㅡ','ㅢ','ㅣ'],
  'circled-hangul': ['㉠','㉡','㉢','㉣','㉤','㉥','㉦','㉧','㉨','㉩','㉪','㉫','㉬','㉭'],
  'circled-latin-lower': ['ⓐ','ⓑ','ⓒ','ⓓ','ⓔ','ⓕ','ⓖ','ⓗ','ⓘ','ⓙ','ⓚ','ⓛ','ⓜ','ⓝ','ⓞ','ⓟ','ⓠ','ⓡ','ⓢ','ⓣ','ⓤ','ⓥ','ⓦ','ⓧ','ⓨ','ⓩ'],
  'circled-number': ['①','②','③','④','⑤','⑥','⑦','⑧','⑨','⑩','⑪','⑫','⑬','⑭','⑮','⑯','⑰','⑱','⑲','⑳']
};


const SYMBOL_FONT = { family: 'Noto Sans Symbols', style: 'Regular' };
let symbolFontAvailable = null;

async function ensureSymbolFont() {
  if (symbolFontAvailable !== null) return symbolFontAvailable;
  try {
    await figma.loadFontAsync(SYMBOL_FONT);
    symbolFontAvailable = true;
  } catch (error) {
    symbolFontAvailable = false;
  }
  return symbolFontAvailable;
}

function shouldNormalizeSymbolFont(mode) {
  return mode === 'circled-number' || mode === 'circled-latin-lower';
}

function normalizeSymbolFont(node, options, baseValue) {
  if (!shouldNormalizeSymbolFont(options.mode) || symbolFontAvailable !== true) return;
  const prefix = typeof options.prefix === 'string' ? options.prefix : '';
  const start = prefix.length;
  const end = start + baseValue.length;
  if (end <= start || end > node.characters.length) return;
  node.setRangeFontName(start, end, SYMBOL_FONT);
}

function postToUI(message) {
  figma.ui.postMessage(message);
}

function getSelectedTextNodes() {
  return figma.currentPage.selection.filter((node) => node.type === 'TEXT');
}

function getSelectedLayerNodes() {
  return [...figma.currentPage.selection];
}

function getSelectionInfo() {
  const total = figma.currentPage.selection.length;
  const textNodes = getSelectedTextNodes();
  return {
    type: 'selection-info',
    total,
    textCount: textNodes.length,
    layerCount: total,
    ignoredCount: Math.max(0, total - textNodes.length)
  };
}

function sendSelectionInfo() {
  postToUI(getSelectionInfo());
}

function absolutePosition(node) {
  const transform = node.absoluteTransform;
  return { x: transform[0][2], y: transform[1][2] };
}

function sortByCanvasPosition(nodes) {
  return [...nodes].sort((a, b) => {
    const ap = absolutePosition(a);
    const bp = absolutePosition(b);
    const rowTolerance = Math.max(8, Math.min(a.height || 16, b.height || 16) * 0.6);

    if (Math.abs(ap.y - bp.y) <= rowTolerance) {
      if (Math.abs(ap.x - bp.x) > 0.5) return ap.x - bp.x;
      return ap.y - bp.y;
    }
    return ap.y - bp.y;
  });
}

function toInteger(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.trunc(number) : fallback;
}

function parseCustomItems(raw) {
  if (!raw) return [];
  return raw
    .split(/\r?\n|,/g)
    .map((value) => value.trim())
    .filter(Boolean);
}

function getFiniteSequence(mode, customRaw) {
  if (mode === 'custom') return parseCustomItems(customRaw);
  return SEQUENCES[mode] || null;
}


function getSequenceLength(options) {
  if (options.mode === 'number' || options.mode === 'number-2' || options.mode === 'number-3') return Infinity;
  if (options.mode === 'hangul-all') return 0xD7A3 - 0xAC00 + 1;
  const sequence = getFiniteSequence(options.mode, options.customRaw);
  return sequence ? sequence.length : 0;
}

function sequenceLabel(mode) {
  const labels = {
    ganada: '가나다',
    consonants: '한글 자음',
    'vowels-basic': '기본 모음',
    'vowels-all': '전체 모음',
    'circled-hangul': '원문자 한글',
    'circled-latin-lower': '원문자 영문',
    'circled-number': '원문자 숫자',
    'hangul-all': '전체 한글 음절',
    number: '숫자',
    'number-2': '숫자 2자리',
    'number-3': '숫자 3자리',
    custom: '사용자 지정 목록'
  };
  return labels[mode] || '선택한 시퀀스';
}

function wrapIndex(index, length) {
  if (!Number.isFinite(length) || length <= 0) return index;
  return ((index % length) + length) % length;
}

function getSequenceValue(options, index) {
  const start = toInteger(options.start, 1);
  const step = toInteger(options.step, 1);
  const logicalIndex = start - 1 + index * step;

  if (options.mode === 'number' || options.mode === 'number-2' || options.mode === 'number-3') {
    const value = String(start + index * step);
    return options.mode === 'number-2' ? value.padStart(2, '0')
      : options.mode === 'number-3' ? value.padStart(3, '0')
        : value;
  }

  if (options.mode === 'hangul-all') {
    const length = 0xD7A3 - 0xAC00 + 1;
    const wrappedIndex = wrapIndex(logicalIndex, length);
    return String.fromCharCode(0xAC00 + wrappedIndex);
  }

  const sequence = getFiniteSequence(options.mode, options.customRaw);
  if (!sequence || sequence.length === 0) return null;
  return sequence[wrapIndex(logicalIndex, sequence.length)];
}

async function loadFontsForNode(node) {
  if (node.hasMissingFont) {
    throw new Error(`누락된 폰트가 있는 텍스트가 포함되어 있습니다: ${node.name}`);
  }

  let fonts = [];
  if (node.characters.length > 0) {
    fonts = node.getRangeAllFontNames(0, node.characters.length);
  } else if (node.fontName !== figma.mixed) {
    fonts = [node.fontName];
  }

  const uniqueFonts = [];
  const seen = new Set();

  for (const font of fonts) {
    const key = `${font.family}\u0000${font.style || ''}\u0000${JSON.stringify(font.variationSettings || {})}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueFonts.push(font);
    }
  }

  await Promise.all(uniqueFonts.map((font) => figma.loadFontAsync(font)));
}

function replaceTextPreservingStyle(node, newText) {
  const oldLength = node.characters.length;

  if (oldLength === 0) {
    node.characters = newText;
    return;
  }

  // Insert at the beginning and inherit the style of the existing first character.
  // Then delete the old content. This behaves better with mixed-style text than
  // assigning node.characters directly.
  node.insertCharacters(0, newText, 'AFTER');
  node.deleteCharacters(newText.length, newText.length + oldLength);
}

function firstRangeValue(node, methodName, fallbackProperty) {
  try {
    if (node.characters.length > 0 && typeof node[methodName] === 'function') {
      const value = node[methodName](0, 1);
      if (value !== figma.mixed) return value;
    }
  } catch (error) {
    // Fall back to the node-level property below.
  }

  const value = node[fallbackProperty];
  return value === figma.mixed ? null : value;
}

async function createSequenceTextNode(sourceNode, finalValue, baseValue, options) {
  const sequenceNode = figma.createText();
  sequenceNode.name = finalValue;

  const sourceFont = firstRangeValue(sourceNode, 'getRangeFontName', 'fontName');
  const fontToUse = sourceFont || sequenceNode.fontName;
  await figma.loadFontAsync(fontToUse);
  sequenceNode.fontName = fontToUse;

  const fontSize = firstRangeValue(sourceNode, 'getRangeFontSize', 'fontSize');
  if (typeof fontSize === 'number') sequenceNode.fontSize = fontSize;

  const lineHeight = firstRangeValue(sourceNode, 'getRangeLineHeight', 'lineHeight');
  if (lineHeight) sequenceNode.lineHeight = lineHeight;

  const letterSpacing = firstRangeValue(sourceNode, 'getRangeLetterSpacing', 'letterSpacing');
  if (letterSpacing) sequenceNode.letterSpacing = letterSpacing;

  const fills = firstRangeValue(sourceNode, 'getRangeFills', 'fills');
  if (Array.isArray(fills)) sequenceNode.fills = [...fills];

  const textCase = firstRangeValue(sourceNode, 'getRangeTextCase', 'textCase');
  if (textCase) sequenceNode.textCase = textCase;

  const textDecoration = firstRangeValue(sourceNode, 'getRangeTextDecoration', 'textDecoration');
  if (textDecoration) sequenceNode.textDecoration = textDecoration;

  sequenceNode.opacity = sourceNode.opacity;
  sequenceNode.textAutoResize = 'WIDTH_AND_HEIGHT';
  sequenceNode.characters = finalValue;

  normalizeSymbolFont(sequenceNode, options, baseValue);
  return sequenceNode;
}

function hasInstanceAncestor(node) {
  let parent = node.parent;
  while (parent) {
    if (parent.type === 'INSTANCE') return true;
    parent = parent.parent;
  }
  return false;
}

function isAutoLayoutParent(parent) {
  return Boolean(parent && 'layoutMode' in parent && parent.layoutMode !== 'NONE');
}

function validateAutoLayoutTarget(node) {
  const parent = node.parent;
  if (!parent || typeof parent.insertChild !== 'function' || !('children' in parent)) {
    throw new Error(`Auto Layout으로 묶을 수 없는 텍스트가 포함되어 있습니다: ${node.name}`);
  }

  if (hasInstanceAncestor(node)) {
    throw new Error(`인스턴스 내부 텍스트는 새 Auto Layout으로 재그룹화할 수 없습니다: ${node.name}. 인스턴스를 분리한 뒤 다시 시도해 주세요.`);
  }
}

async function createSequenceAutoLayoutPair(node, finalValue, baseValue, options, placement) {
  validateAutoLayoutTarget(node);
  const parent = node.parent;

  const index = parent.children.indexOf(node);
  const originalX = node.x;
  const originalY = node.y;
  const originalName = node.name;
  const parentUsesAutoLayout = isAutoLayoutParent(parent);
  let originalLayoutPositioning = null;

  if (parentUsesAutoLayout) {
    try {
      originalLayoutPositioning = node.layoutPositioning;
    } catch (error) {
      originalLayoutPositioning = null;
    }
  }

  const sequenceNode = await createSequenceTextNode(node, finalValue, baseValue, options);
  const frame = figma.createFrame();
  frame.name = placement === 'append'
    ? `${originalName}${finalValue}`
    : `${finalValue}${originalName}`;
  frame.fills = [];
  frame.strokes = [];
  frame.clipsContent = false;
  frame.layoutMode = 'HORIZONTAL';
  frame.primaryAxisSizingMode = 'AUTO';
  frame.counterAxisSizingMode = 'AUTO';
  frame.primaryAxisAlignItems = 'MIN';
  frame.counterAxisAlignItems = 'BASELINE';
  frame.itemSpacing = 4;
  frame.paddingTop = 0;
  frame.paddingRight = 0;
  frame.paddingBottom = 0;
  frame.paddingLeft = 0;

  parent.insertChild(Math.max(0, index), frame);

  if (parentUsesAutoLayout && originalLayoutPositioning === 'ABSOLUTE') {
    try {
      frame.layoutPositioning = 'ABSOLUTE';
      frame.x = originalX;
      frame.y = originalY;
    } catch (error) {
      // Keep the frame in normal auto-layout flow if absolute positioning is unavailable.
    }
  } else if (!parentUsesAutoLayout) {
    frame.x = originalX;
    frame.y = originalY;
  }

  // Child order controls whether the sequence appears before or after the original text.
  if (placement === 'append') {
    frame.appendChild(node);
    frame.appendChild(sequenceNode);
  } else {
    frame.appendChild(sequenceNode);
    frame.appendChild(node);
  }

  try { sequenceNode.layoutPositioning = 'AUTO'; } catch (error) {}
  try { sequenceNode.layoutGrow = 0; } catch (error) {}
  try { sequenceNode.layoutAlign = 'INHERIT'; } catch (error) {}
  try { node.layoutPositioning = 'AUTO'; } catch (error) {}
  try { node.layoutGrow = 0; } catch (error) {}
  try { node.layoutAlign = 'INHERIT'; } catch (error) {}

  return frame;
}

function validateOptions(options, nodeCount) {
  const start = toInteger(options.start, 1);
  const step = toInteger(options.step, 1);

  if (step === 0 && nodeCount > 1) {
    // Step 0 is valid and intentionally repeats the same value.
  }

  if (options.mode === 'custom' && parseCustomItems(options.customRaw).length === 0) {
    throw new Error('사용자 지정 목록에 항목을 입력해 주세요.');
  }

  if (!options.mode) {
    throw new Error('순서 종류를 선택해 주세요.');
  }

  return { start, step };
}

async function applySequence(options) {
  const selectionType = options.selectionType === 'layer' ? 'layer' : 'text';
  let nodes = selectionType === 'layer' ? getSelectedLayerNodes() : getSelectedTextNodes();
  const ignoredCount = selectionType === 'text'
    ? Math.max(0, figma.currentPage.selection.length - nodes.length)
    : 0;

  if (nodes.length === 0) {
    throw new Error(selectionType === 'layer'
      ? '레이어를 1개 이상 선택해 주세요.'
      : '텍스트 레이어를 1개 이상 선택해 주세요.');
  }

  validateOptions(options, nodes.length);


  if (options.order === 'canvas') {
    nodes = sortByCanvasPosition(nodes);
  } else if (options.order === 'canvas-reverse') {
    nodes = sortByCanvasPosition(nodes).reverse();
  }

  const prefix = typeof options.prefix === 'string' ? options.prefix : '';
  const suffix = typeof options.suffix === 'string' ? options.suffix : '';
  const values = [];
  const baseValues = [];

  for (let index = 0; index < nodes.length; index++) {
    const value = getSequenceValue(options, index);

    if (value === null) {
      throw new Error(options.mode === 'custom'
        ? '사용자 지정 목록에 항목을 1개 이상 입력해 주세요.'
        : '선택한 시퀀스에 사용할 수 있는 항목이 없습니다.');
    }

    baseValues.push(value);
    values.push(`${prefix}${value}${suffix}`);
  }

  if (selectionType === 'text') {
    // Figma requires fonts to be loaded before text properties are changed.
    for (const node of nodes) {
      await loadFontsForNode(node);
    }

    if (shouldNormalizeSymbolFont(options.mode)) {
      await ensureSymbolFont();
    }
  }

  const requestedApplyMode = options.applyMode;
  const applyMode = selectionType === 'layer'
    ? (requestedApplyMode === 'prepend-layer-name' || requestedApplyMode === 'append-layer-name'
      ? requestedApplyMode
      : 'rename-layer')
    : (requestedApplyMode === 'prepend-auto-layout' || requestedApplyMode === 'append-auto-layout'
      ? requestedApplyMode
      : 'replace');

  if (applyMode === 'rename-layer' || applyMode === 'prepend-layer-name' || applyMode === 'append-layer-name') {
    for (let index = 0; index < nodes.length; index++) {
      const originalName = nodes[index].name;
      if (applyMode === 'rename-layer') {
        nodes[index].name = values[index];
      } else if (applyMode === 'prepend-layer-name') {
        nodes[index].name = `${values[index]}${originalName}`;
      } else {
        nodes[index].name = `${originalName}${values[index]}`;
      }
    }
  } else if (applyMode === 'prepend-auto-layout' || applyMode === 'append-auto-layout') {
    // Validate every target before mutating the document so an unsupported layer
    // does not leave the selection only partially converted.
    for (const node of nodes) validateAutoLayoutTarget(node);

    const placement = applyMode === 'append-auto-layout' ? 'append' : 'prepend';
    for (let index = 0; index < nodes.length; index++) {
      await createSequenceAutoLayoutPair(nodes[index], values[index], baseValues[index], options, placement);
    }
  } else {
    for (let index = 0; index < nodes.length; index++) {
      replaceTextPreservingStyle(nodes[index], values[index]);
      normalizeSymbolFont(nodes[index], options, baseValues[index]);

      // Keep the layer name synchronized with the final visible text.
      // This includes any prefix/suffix applied by the plugin.
      nodes[index].name = values[index];
    }
  }

  return {
    count: nodes.length,
    selectionType,
    ignoredCount,
    applyMode,
    first: values[0],
    last: values[values.length - 1]
  };
}

figma.ui.onmessage = async (message) => {
  if (!message || typeof message !== 'object') return;

  switch (message.type) {
    case 'ui-ready':
    case 'request-selection-info':
      sendSelectionInfo();
      break;

    case 'apply':
      try {
        const result = await applySequence(message.options || {});
        postToUI({ type: 'apply-success', ...result });
        const actionText = result.applyMode === 'prepend-auto-layout'
          ? '개 텍스트 앞에 시퀀스 레이어를 추가했습니다.'
          : result.applyMode === 'append-auto-layout'
            ? '개 텍스트 뒤에 시퀀스 레이어를 추가했습니다.'
            : result.applyMode === 'rename-layer'
              ? '개 레이어명을 수정했습니다.'
              : result.applyMode === 'prepend-layer-name'
                ? '개 레이어명 앞에 시퀀스 값을 추가했습니다.'
                : result.applyMode === 'append-layer-name'
                  ? '개 레이어명 뒤에 시퀀스 값을 추가했습니다.'
                  : '개 텍스트에 시퀀스를 적용했습니다.';
        figma.notify(`${result.count}${actionText}`);
      } catch (error) {
        const text = error && error.message ? error.message : '알 수 없는 오류가 발생했습니다.';
        postToUI({ type: 'apply-error', message: text });
        figma.notify(text, { error: true });
      }
      break;

    default:
      break;
  }
};

figma.on('selectionchange', sendSelectionInfo);
figma.on('currentpagechange', sendSelectionInfo);
