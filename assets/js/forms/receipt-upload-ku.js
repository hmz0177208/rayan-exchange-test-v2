/* Standalone Rayyan workflow; Vanilla JavaScript, no CMS runtime. */

document.addEventListener("DOMContentLoaded", function() {
    const receiptForm = document.getElementById('receipt-upload-form');
    if (receiptForm) {
        receiptForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const urlParams = new URLSearchParams(window.location.search);
            const trackingCode = urlParams.get('tracking') || '';

            // عجلة انتظار مركزية
            let overlay = document.getElementById('custom-loading-overlay');
            if (!overlay) {
                overlay = document.createElement('div');
                overlay.id = 'custom-loading-overlay';
                overlay.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); display: flex; flex-direction: column; justify-content: center; align-items: center; z-index: 99999; font-family: Cairo, sans-serif;';
                overlay.innerHTML = '<div style="background: #fff; padding: 30px 40px; border-radius: 12px; box-shadow: 0 5px 20px rgba(0,0,0,0.3); text-align: center;"><div style="width: 50px; height: 50px; border: 5px solid #f3f3f3; border-top: 5px solid #0a8f6e; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 15px auto;"></div><span style="font-size: 16px; font-weight: bold; color: #333;">پسووڵەی پارەدان بار دەکرێت...</span></div>';
                document.body.appendChild(overlay);

                if (!document.getElementById('spin-style')) {
                    const st = document.createElement('style');
                    st.id = 'spin-style';
                    st.innerHTML = '@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }';
                    document.head.appendChild(st);
                }
            }
            overlay.style.display = 'flex';

            // ضغط صور الإيصالات وإرسالها لجوجل شيت
            const fileInput = document.getElementById('rayyanform-62-field_20');
            let imagesBase64 = [];
            
            if (fileInput && fileInput.files.length > 0) {
                for (let i = 0; i < fileInput.files.length; i++) {
                    const base64 = await compressImage(fileInput.files[i], 600, 0.5);
                    imagesBase64.push(base64);
                }
            }

            async function compressImage(file, maxWidth = 600, quality = 0.5) {
                return new Promise((resolve) => {
                    const reader = new FileReader();
                    reader.readAsDataURL(file);
                    reader.onload = e => {
                        const img = new Image();
                        img.src = e.target.result;
                        img.onload = () => {
                            const canvas = document.createElement('canvas');
                            let w = img.width, h = img.height;
                            if (w > maxWidth) { h = Math.round((h * maxWidth) / w); w = maxWidth; }
                            canvas.width = w; canvas.height = h;
                            const ctx = canvas.getContext('2d');
                            ctx.drawImage(img, 0, 0, w, h);
                            resolve(canvas.toDataURL('image/jpeg', quality));
                        };
                        img.onerror = () => resolve("");
                    };
                    reader.onerror = () => resolve("");
                });
            }

            try {
                const payload = {
                    action: 'uploadReceipt',
                    trackingCode: trackingCode,
                    receipts: imagesBase64
                };

                const googleAppsScriptURL = 'https://script.google.com/macros/s/AKfycbzaObeZkPtIesAdpEZ4pCIOQ-2EveIaCjqRwixztDvbhrtpxglxATa5_Chdb9OutCKJ/exec';
                await fetch(googleAppsScriptURL, {
                    method: 'POST',
                    mode: 'no-cors',
                    body: JSON.stringify(payload)
                });
            } catch (err) {
                console.error(err);
            }

            overlay.style.display = 'none';

            // إظهار نافذة النجاح المنبثقة وربط زر التتبع برقم الحجز
            const popup = document.getElementById('success-popup');
            const trackLink = document.getElementById('track-btn-link');
            if (popup && trackLink) {
                trackLink.href = 'track.html?tracking=' + encodeURIComponent(trackingCode);
                popup.style.display = 'flex';
            }
        });
    }
});
