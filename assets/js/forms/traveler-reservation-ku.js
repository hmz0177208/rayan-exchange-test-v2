/* Standalone Rayyan workflow; Vanilla JavaScript, no CMS runtime. */

document.addEventListener('DOMContentLoaded', function() {
    const form = document.querySelector('#rayyanform-form-83');
    
    // تاريخ السفر
    const dateInput = document.querySelector('#dete');
    if (dateInput) {
        dateInput.setAttribute('min', new Date().toISOString().split('T')[0]);
    }

    if (form) {
        form.addEventListener('submit', async function(event) {
            event.preventDefault();

            // 1. التحقق من رقم الهاتف
            const phoneInput = document.querySelector('#nimber');
            const phoneVal = phoneInput ? phoneInput.value.trim() : '';
            if (phoneInput && !/^07\d{9}$/.test(phoneVal)) {
                alert('تکایە ژمارەی تەلەفۆنی عێراقیی دروست بنووسە؛ دەبێت ١١ ژمارە بێت و بە 07 دەست پێ بکات.');
                phoneInput.focus();
                return false;
            }

            // 2. التحقق من الاسم الكامل
            const nameInput = document.querySelector('#namea');
            const nameVal = nameInput ? nameInput.value.trim() : '';
            if (nameInput && nameVal.split(/\s+/).length < 2) {
                alert('تکایە ناوی تەواو بنووسە (لانیکەم دوو بەش).');
                nameInput.focus();
                return false;
            }

            // 3. التحقق الإجباري من إرفاق الصور الست كاملة قبل المتابعة
            const requiredImages = [
                { selector: '#rayyanform-83-field_19', label: 'صورة جواز السفر' },
                { selector: '#rayyanform-83-field_20', label: 'وێنەی پێشەوەی کارتی نیشتمانی' },
                { selector: '#rayyanform-83-field_28', label: 'وێنەی پشتەوەی کارتی نیشتمانی' },
                { selector: '#rayyanform-83-field_29', label: 'وێنەی پێشەوەی کارتی نیشتەجێبوون' },
                { selector: '#rayyanform-83-field_30', label: 'وێنەی پشتەوەی کارتی نیشتەجێبوون' },
                { selector: '#rayyanform-83-field_31', label: 'صورة الوجه بشكل واضح' }
            ];

            for (const imgField of requiredImages) {
                const inputEl = document.querySelector(imgField.selector);
                if (!inputEl || !inputEl.files || inputEl.files.length === 0) {
                    alert('تکایە وێنەی "' + imgField.label + '" بار بکە بۆ پشتڕاستکردنەوەی داواکاری.');
                    if (inputEl) inputEl.focus();
                    return false;
                }
            }

            // إنشاء واجهة الانتظار (Overlay) في منتصف الشاشة تماماً
            let overlay = document.getElementById('custom-loading-overlay');
            if (!overlay) {
                overlay = document.createElement('div');
                overlay.id = 'custom-loading-overlay';
                overlay.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); display: flex; flex-direction: column; justify-content: center; align-items: center; z-index: 99999; font-family: Cairo, sans-serif;';
                overlay.innerHTML = '<div style="background: #fff; padding: 30px 40px; border-radius: 12px; box-shadow: 0 5px 20px rgba(0,0,0,0.3); text-align: center;"><div style="width: 50px; height: 50px; border: 5px solid #f3f3f3; border-top: 5px solid #0a8f6e; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 15px auto;"></div><span style="font-size: 16px; font-weight: bold; color: #333;">تکایە چاوەڕێ بکە؛ زانیارییەکانی داواکاری بار دەکرێن...</span></div>';
                document.body.appendChild(overlay);

                if (!document.getElementById('spin-style')) {
                    const st = document.createElement('style');
                    st.id = 'spin-style';
                    st.innerHTML = '@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }';
                    document.head.appendChild(st);
                }
            }
            overlay.style.display = 'flex';

            const trackingCode = String(Math.floor(100000 + Math.random() * 900000));
            const queueNumber = String(Math.floor(100 + Math.random() * 900));
            const travelDateVal = document.querySelector('#dete')?.value || '';
            const amountVal = document.querySelector('#wp')?.value || '';
            
            // جلب النص الكامل لطريقة الدفع المختارة
            const paymentSelect = document.querySelector('#pa');
            const paymentVal = paymentSelect && paymentSelect.selectedIndex >= 0 ? paymentSelect.options[paymentSelect.selectedIndex].text : 'دیاری نەکراوە';

            try {
                // دالة ضغط الصور
                async function compressImage(file, maxWidth = 600, quality = 0.5) {
                    if (!file) return "";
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

                const payload = {
                    trackingCode, queueNumber, namea: nameVal, nimber: phoneVal, wp: amountVal,
                    travelType: document.querySelector('#rayyanform-83-field_24')?.value || '',
                    receiveLocation: document.querySelector('#rayyanform-83-field_25')?.value || '',
                    dete: travelDateVal, iqd: document.querySelector('#iqd')?.value || '',
                    pa: paymentVal,
                    passport: await compressImage(document.querySelector('#rayyanform-83-field_19')?.files[0]),
                    idFront: await compressImage(document.querySelector('#rayyanform-83-field_20')?.files[0]),
                    idBack: await compressImage(document.querySelector('#rayyanform-83-field_28')?.files[0]),
                    residenceFront: await compressImage(document.querySelector('#rayyanform-83-field_29')?.files[0]),
                    residenceBack: await compressImage(document.querySelector('#rayyanform-83-field_30')?.files[0]),
                    face: await compressImage(document.querySelector('#rayyanform-83-field_31')?.files[0])
                };

                const googleAppsScriptURL = 'https://script.google.com/macros/s/AKfycbzaObeZkPtIesAdpEZ4pCIOQ-2EveIaCjqRwixztDvbhrtpxglxATa5_Chdb9OutCKJ/exec';
                await fetch(googleAppsScriptURL, {
                    method: 'POST',
                    mode: 'no-cors',
                    body: JSON.stringify(payload)
                });

            } catch (err) {
                console.error("Error:", err);
            }

            // الانتقال لصفحة تأكيد الطلب مع تمرير البيانات
            const redirectURL = '../reservation/index.html?' + 
                'name=' + encodeURIComponent(nameVal) + 
                '&date=' + encodeURIComponent(travelDateVal) + 
                '&queue=' + encodeURIComponent(queueNumber) + 
                '&tracking=' + encodeURIComponent(trackingCode) + 
                '&amount=' + encodeURIComponent(amountVal) +
                '&payment=' + encodeURIComponent(paymentVal);

            window.location.href = redirectURL;
        });
    }
});
