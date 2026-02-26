// PDF.jsのワーカー設定 (CDNから読み込み)
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

const uploadInput = document.getElementById('pdf-upload');
const fileNameDisplay = document.getElementById('file-name');
const imageContainer = document.getElementById('image-container');
const loadingIndicator = document.getElementById('loading');

uploadInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
        alert('PDFファイルを選択してください。');
        return;
    }

    // UIのリセット
    fileNameDisplay.textContent = file.name;
    imageContainer.innerHTML = '';
    loadingIndicator.classList.remove('hidden');

    try {
        const arrayBuffer = await file.arrayBuffer();

        // PDFの読み込み
        const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
        const totalPages = pdf.numPages;

        // ページを1枚ずつ順番に処理して表示する
        for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
            const page = await pdf.getPage(pageNum);

            // 画質とファイルサイズのバランスをとるためにスケールを2.0に戻す (JPEG圧縮との併用)
            const viewport = page.getViewport({ scale: 2.0 });

            // 描画用のキャンバスを作成
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');
            canvas.width = viewport.width;
            canvas.height = viewport.height;

            // PDFの背景が透過されている場合に黒くならないよう、背景を白で塗りつぶす
            context.fillStyle = '#ffffff';
            context.fillRect(0, 0, canvas.width, canvas.height);

            const renderContext = {
                canvasContext: context,
                viewport: viewport
            };

            // キャンバスにPDFのページを描画
            await page.render(renderContext).promise;

            // ブラウザのPNG生成は圧縮率が指定できないため、JPEGに変更して品質を80% (0.8) に設定
            const imgDataUrl = canvas.toDataURL('image/jpeg', 0.8);

            // 変換した画像を <img> タグにセット
            const imgElement = document.createElement('img');
            imgElement.src = imgDataUrl;
            imgElement.className = 'page-image';
            imgElement.alt = `Page ${pageNum}`;

            // 表示用のラッパーを作成
            const wrapper = document.createElement('div');
            wrapper.className = 'page-wrapper';

            const label = document.createElement('span');
            label.textContent = `ページ ${pageNum} / ${totalPages} (長押しで保存)`;

            wrapper.appendChild(label);
            wrapper.appendChild(imgElement);

            // 画面に追加
            imageContainer.appendChild(wrapper);
        }
    } catch (error) {
        console.error('PDFパースエラー:', error);
        alert('PDFファイルの読み込みに失敗しました。ファイルが破損しているか、パスワード保護されている可能性があります。');
    } finally {
        loadingIndicator.classList.add('hidden');
    }
});
