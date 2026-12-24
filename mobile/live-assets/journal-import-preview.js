const form = document.querySelector('#catalog-import-form');
const contents = document.querySelector('#catalog-data');
const filePicker = document.querySelector('#catalog-file');
const result = document.querySelector('#import-result');
const errorList = document.querySelector('#import-errors');
const maxSize = 256 * 1024;
const messages = {
  catalogInvalidRow: '字段必须为文本且在长度限制内。',
  catalogMissingFields: '请填写期刊、期号、题名和作者数组。',
  catalogInvalidYear: '年份请用四位数字，例如 2026。',
  catalogInvalidIdentifiers: '请填写有效的 DOI 或来源标识。',
  catalogDuplicateRow: '目录内条目重复，或 DOI 与来源标识冲突。'
};

function showResult(message, errors = []) {
  result.textContent = message;
  errorList.replaceChildren();
  for (const {row, key} of errors) {
    const item = document.createElement('li');
    item.textContent = '第 ' + row + ' 条：' + messages[key];
    errorList.append(item);
  }
  errorList.hidden = !errors.length;
}

document.querySelector('#catalog-example').addEventListener('click', () => {
  contents.value = JSON.stringify([
    {journal: 'Urban Ecology Notes', volume: '12', issue: '3', title: 'Microclimates in Community Gardens',
      authors: ['柳南嘉', '沈明溪'], sourceKey: 'demo-ecology:2026-12-3-01'},
    {journal: 'Materials Methods Review', volume: '8', issue: '3', title: 'Thermal Calibration of Thin Film Sensors',
      authors: ['周泽林', '蒋语微'], sourceKey: 'demo-materials:2026-8-3-02'}
  ], null, 2);
  showResult('');
  contents.focus();
});

filePicker.addEventListener('change', async () => {
  const file = filePicker.files[0];
  if (!file) return;
  if (file.size > maxSize) {
    showResult('文件超过 256 KB。');
    return;
  }
  try {
    const value = await file.text();
    if (filePicker.files[0] !== file) return;
    contents.value = value.replace(/^\uFEFF/, '');
    showResult('文件已读取，可以校验并导入。');
  } catch {
    showResult('文件读取失败，请重新选择。');
  }
});

form.addEventListener('submit', event => {
  event.preventDefault();
  if (new Blob([contents.value]).size > maxSize) {
    showResult('目录超过 256 KB。');
    return;
  }
  let rows;
  try {
    rows = JSON.parse(contents.value);
  } catch {
    showResult('无法读取 JSON，请检查格式。');
    return;
  }
  if (!Array.isArray(rows) || !rows.length || rows.length > journalCatalog.maximumRows) {
    showResult('每次请提供 1 至 ' + journalCatalog.maximumRows + ' 条记录组成的 JSON 数组。');
    return;
  }
  const { next, changes, errors } = journalCatalog.prepareImport(rows);
  if (errors.length) {
    showResult('校验未通过，本次目录未更新。', errors);
    return;
  }
  try {
    journalCatalog.save(next);
  } catch {
    showResult('浏览器未能保存本次更新。');
    return;
  }
  showResult('新增 ' + changes.added + ' 篇，更新 ' + changes.updated + ' 篇，未改动 ' + changes.unchanged + ' 篇。');
});
