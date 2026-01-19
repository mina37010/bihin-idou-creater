// URL パラメータ取得
const urlParams = new URLSearchParams(window.location.search);
const sheetUrl = urlParams.get('sheetUrl');

if (sheetUrl) {
    loadCSVData(sheetUrl);
} else {
    alert('URLパラメータに sheetUrl を指定してください。');
}



// ==============================
// シート構造定義（シートの構造が変わったらここをいじる）
// ==============================
const CONFIG = {
    startRow: 9, // データ開始行（0-based / シート上では10行目）

    blocks: [
        //nameCol: 備品の名前が書かれてる行, spaceBase:行きの車が書かれている行, valueBase:行きの備品の数が書かれているぎょう
        //備品リスト左のブロック
        { nameCol: 0,  spaceBase: 3,  valueBase: 4 },
        // 備品リスト右のブロック
        { nameCol: 9,  spaceBase: 12, valueBase: 13 },
        // 追加備品のブロック
        { nameCol: 19, spaceBase: 20, valueBase: 21 }
    ]
};

// CSV 読み込み
function loadCSVData(sheetUrl) {
    document.getElementById('loadingText').style.display = 'block';

    const match = sheetUrl.match(/spreadsheets\/d\/([^\/]+)/);
    if (!match) {
        alert('無効な Google Sheets URL です。');
        return;
    }

    const sheetId = match[1];
    const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`;

    fetch(csvUrl)
        .then(res => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.text();
        })
        .then(csv => {
            document.getElementById('loadingText').style.display = 'none';
            const rows = csv.split('\n');

            document.getElementById('button1').onclick = () => displayColumns(rows, 0);
            document.getElementById('button2').onclick = () => displayColumns(rows, 2);
            document.getElementById('button3').onclick = () => displayColumns(rows, 4);
            document.getElementById('copyCurrentButton').onclick = copyCurrentDisplayedData;
        })
        .catch(err => {
            console.error('CSVの読み込みに失敗しました:', err);
        });
}

// ==============================
// 列抽出・整形
// ==============================
function displayColumns(rows, columnOffset) {
    const resultArray = [];
    let preSpace = "";

    CONFIG.blocks.forEach(block => {
        for (let i = CONFIG.startRow; i < rows.length; i++) {
            const cells = rows[i].split(',');

            const nameCol  = block.nameCol;
            const spaceCol = block.spaceBase + columnOffset;
            const valueCol = block.valueBase + columnOffset;

            if (!cells[nameCol] || !cells[valueCol]) continue;

            const spaceValue =
                cells[spaceCol] !== "" ? cells[spaceCol] : preSpace;

            resultArray.push([
                cells[nameCol],
                spaceValue,
                cells[valueCol]
            ]);

            if (cells[spaceCol] !== "") {
                preSpace = cells[spaceCol];
            }
        }
    });

    sortAndRender(resultArray);
}

// ==============================
// ソート & 表示
// ==============================
function sortAndRender(resultArray) {
    resultArray.sort((a, b) =>
        a[1].toLowerCase().localeCompare(b[1].toLowerCase())
    );

    const csvContentDiv = document.getElementById('csvContent');
    csvContentDiv.innerHTML = '';

    let prevValue = "";

    const toggleContainer = document.createElement('div');
    csvContentDiv.appendChild(toggleContainer);

    resultArray.forEach(item => {
        const displayValue = item[1];
        const key = toSafeKey(displayValue);

        if (displayValue !== prevValue) {
            const heading = document.createElement('h3');
            heading.textContent = `→ ${displayValue}`;
            heading.dataset.key = key;
            csvContentDiv.appendChild(heading);

            const btn = document.createElement('button');
            btn.textContent = `表示: ${displayValue}`;
            btn.onclick = () => toggleGroup(key, btn);
            toggleContainer.appendChild(btn);

            prevValue = displayValue;
        }

        const p = document.createElement('p');
        p.textContent = `${item[0]} : ${item[2]}`;
        p.dataset.key = key;
        p.classList.add('row-item');
        csvContentDiv.appendChild(p);
    });
}


// ==============================
// 表示／非表示切り替え
// ==============================
function toggleGroup(key, button) {
    const rows = document.querySelectorAll(`.row-item[data-key="${key}"]`);
    const heading = document.querySelector(`h3[data-key="${key}"]`);

    const hidden = heading && heading.style.display === 'none';

    if (heading) heading.style.display = hidden ? 'block' : 'none';
    rows.forEach(r => r.style.display = hidden ? 'block' : 'none');

    button.textContent = hidden
        ? `表示: ${decodeURIComponent(key.slice(2))}`
        : `非表示: ${decodeURIComponent(key.slice(2))}`;
}

// ==============================
// 表示中データコピー
// ==============================
function copyCurrentDisplayedData() {
    const elements = document.querySelectorAll('#csvContent h3, #csvContent p');

    const text = Array.from(elements)
        .filter(el => el.style.display !== 'none')
        .map(el => el.textContent)
        .join('\n');

    if (!text) {
        alert('表示されているデータがありません。');
        return;
    }

    navigator.clipboard.writeText(text)
        .then(() => alert('データがコピーされました！'))
        .catch(err => alert('コピーに失敗しました: ' + err));
}


function toSafeKey(str) {
    return 'k_' + encodeURIComponent(str);
}