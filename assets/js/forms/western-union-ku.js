/* Standalone Rayyan workflow; Vanilla JavaScript, no CMS runtime. */

document.addEventListener('DOMContentLoaded', function() {
    const selectField = document.getElementById('rayyanform-62-field_13');
    if (!selectField) return;

    // ربط كل خيار دلالياً مع عنصر العرض الخاص به بدقة تامة لجميع طرق الدفع
    const paymentContainers = {
        'سادفع عبر سويج switch': document.getElementById('payment-switch'),
        'سادفع عبر بنك العراق الأول FIB': document.getElementById('rayyanform-62-field_16-container'),
        'سادفع عبر رافدين ماستر': document.getElementById('rayyanform-62-field_17-container'),
        'سادفع عبر FAST PAY': document.getElementById('rayyanform-62-field_22-container'),
        'سادفع عبر الطيف الإسلامي': document.getElementById('rayyanform-62-field_19-container'),
        'سادفع عبر زين كاش': document.getElementById('payment-zain')
    };

    function updatePaymentInfo() {
        const selectedValue = selectField.value;

        // إخفاء جميع الحاويات أولاً بشكل قاطع
        Object.values(paymentContainers).forEach(container => {
            if (container) {
                container.style.display = 'none';
                container.style.setProperty('display', 'none', 'important');
            }
        });

        // إظهار الحاوية المرتبطة بالخيار المحدد فقط
        const targetContainer = paymentContainers[selectedValue];
        if (targetContainer) {
            targetContainer.style.display = 'block';
            targetContainer.style.setProperty('display', 'block', 'important');
        }
    }

    // الاستماع لحدث التغيير
    selectField.addEventListener('change', updatePaymentInfo);

    // التشغيل عند تحميل الصفحة في حال وجود خيار افتراضي
    updatePaymentInfo();
});

/* --- workflow block --- */

document.addEventListener('DOMContentLoaded', function() {
    const googleScriptUrl = 'https://script.google.com/macros/s/AKfycbxL99luGVkFdC3jgLzN0uQ463Hri7riiRR0dCa3e5ZPg07m0-14BisSUKdFdI1_Z46u/exec';
    const exchangeRate = 1520;

    // شاشة الانتظار المضمونة
    let loadingOverlay = document.getElementById('loadingOverlay');
    if (!loadingOverlay) {
        loadingOverlay = document.createElement('div');
        loadingOverlay.id = 'loadingOverlay';
        loadingOverlay.style.cssText = 'display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); z-index:999999; justify-content:center; align-items:center; color:#fff; font-size:18px; font-family:sans-serif; flex-direction:column; text-align:center; padding:20px;';
        loadingOverlay.innerHTML = '<div style="margin-bottom:15px; border:5px solid #f3f3f3; border-top:5px solid #3498db; border-radius:50%; width:50px; height:50px; animation:spin 1s linear infinite;"></div><div id="loadingText">بەڵگەنامەکان بار دەکرێن و داواکاری پشتڕاست دەکرێتەوە...<br>تکایە چاوەڕێ بکە و پەڕەکە داخە مەکە</div><style>@keyframes spin{0%{transform:rotate(0deg);}100%{transform:rotate(360deg);}}</style>';
        document.body.appendChild(loadingOverlay);
    }

    const amountInput = document.getElementById('rayyanform-62-field_7');
    const iqdDisplay = document.getElementById('iqd-value');
    if (amountInput) {
        amountInput.addEventListener('input', function() {
            const usd = parseFloat(this.value) || 0;
            if (iqdDisplay) {
                iqdDisplay.innerText = (usd * exchangeRate).toLocaleString('en-US');
            }
        });
    }

    const phoneInput = document.getElementById('rayyanform-62-field_21');
    if (phoneInput) {
        phoneInput.addEventListener('input', function() {
            this.value = this.value.replace(/[^0-9+]/g, '');
        });
    }

    // دالة ضغط الصور لإنشاء Base64 مضغوط ونظيف
    function compressAndReadImage(file) {
        return new Promise((resolve) => {
            if (!file) {
                resolve({ base64: '', mime: '' });
                return;
            }
            const reader = new FileReader();
            reader.onload = function(e) {
                const img = new Image();
                img.onload = function() {
                    const canvas = document.createElement('canvas');
                    let width = img.width;
                    let height = img.height;
                    const maxDim = 800;
                    if (width > maxDim || height > maxDim) {
                        if (width > height) {
                            height = Math.round((height * maxDim) / width);
                            width = maxDim;
                        } else {
                            width = Math.round((width * maxDim) / height);
                            height = maxDim;
                        }
                    }
                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);
                    const compressedBase64 = canvas.toDataURL('image/jpeg', 0.65);
                    resolve({ base64: compressedBase64, mime: 'image/jpeg' });
                };
                img.onerror = () => resolve({ base64: e.target.result, mime: file.type });
                img.src = e.target.result;
            };
            reader.onerror = () => resolve({ base64: '', mime: '' });
            reader.readAsDataURL(file);
        });
    }

    async function getMultipleFilesCompressed(inputElementId) {
        const fileInput = document.getElementById(inputElementId);
        if (!fileInput || !fileInput.files || fileInput.files.length === 0) return [];
        const promises = Array.from(fileInput.files).map(file => compressAndReadImage(file));
        return await Promise.all(promises);
    }

    // المرحلة الأولى
    const nextButton = document.querySelector('#rayyanform-form-62 .rayyanform-page-next');
    if (nextButton) {
        nextButton.addEventListener('click', function(e) {
            let isValid = true;

            const phone = phoneInput ? phoneInput.value.trim() : '';
            const phoneRegex = /^(\+?964|00964|0)?7[0-9]{9}$/;
            if (!phoneRegex.test(phone.replace(/\s+/g, ''))) {
                document.getElementById('error-phone').style.display = 'block';
                isValid = false;
            } else {
                document.getElementById('error-phone').style.display = 'none';
            }

            const sender = document.getElementById('rayyanform-62-field_2')?.value.trim() || '';
            if (sender.split(/\s+/).filter(Boolean).length < 2) {
                document.getElementById('error-sender').style.display = 'block';
                isValid = false;
            } else {
                document.getElementById('error-sender').style.display = 'none';
            }

            const receiver = document.getElementById('rayyanform-62-field_3')?.value.trim() || '';
            if (receiver.split(/\s+/).filter(Boolean).length < 2) {
                document.getElementById('error-receiver').style.display = 'block';
                isValid = false;
            } else {
                document.getElementById('error-receiver').style.display = 'none';
            }

            const email = document.getElementById('rayyanform-62-field_6')?.value.trim() || '';
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                document.getElementById('error-email').style.display = 'block';
                isValid = false;
            } else {
                document.getElementById('error-email').style.display = 'none';
            }

            const amount = parseFloat(amountInput?.value) || 0;
            if (amount < 500) {
                document.getElementById('error-amount').style.display = 'block';
                isValid = false;
            } else {
                document.getElementById('error-amount').style.display = 'none';
            }

            if (!isValid) {
                e.preventDefault();
                e.stopPropagation();
                return;
            }

            const payload = JSON.stringify({
                action: 'step1',
                phone: phone,
                sender: sender,
                receiver: receiver,
                fromCountry: document.getElementById('rayyanform-62-field_4')?.value || 'العراق',
                toCountry: document.getElementById('rayyanform-62-field_5')?.value || '',
                email: email,
                amount: amount
            });

            fetch(googleScriptUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: payload,
                keepalive: true
            }).catch(err => console.error('خطأ في إرسال المرحلة الأولى:', err));
        });
    }

    // المرحلة الثانية
    const submitButton = document.getElementById('rayyanform-submit-62');
    if (submitButton) {
        submitButton.addEventListener('click', async function(e) {
            
            const idCardInput = document.getElementById('rayyanform-62-field_29');
            const receiptInput = document.getElementById('rayyanform-62-field_20');

            if (!idCardInput || !idCardInput.files || idCardInput.files.length === 0) {
                e.preventDefault();
                e.stopPropagation();
                alert('⚠️ تکایە پێش پشتڕاستکردنەوەی داواکاری، وێنەی ناسنامە بار بکە.');
                return;
            }

            if (!receiptInput || !receiptInput.files || receiptInput.files.length === 0) {
                e.preventDefault();
                e.stopPropagation();
                alert('⚠️ تکایە پێش پشتڕاستکردنەوەی داواکاری، وێنەی پسووڵەی گواستنەوە بار بکە.');
                return;
            }

            if (loadingOverlay) loadingOverlay.style.display = 'flex';
            submitButton.disabled = true;

            const phone = phoneInput ? phoneInput.value.trim() : '';
            const sender = document.getElementById('rayyanform-62-field_2')?.value || '';
            const receiver = document.getElementById('rayyanform-62-field_3')?.value || '';
            const amount = amountInput?.value || '0';
            
            const payMethodElem = document.getElementById('rayyanform-62-field_13');
            const payMethod = payMethodElem ? payMethodElem.value : '';

            try {
                let idCardData = await compressAndReadImage(idCardInput.files[0]);
                const receiptsArray = await getMultipleFilesCompressed('rayyanform-62-field_20');

                const payload = JSON.stringify({
                    action: 'step2',
                    phone: phone,
                    payMethod: payMethod,
                    idCardBase64: idCardData.base64,
                    idCardMime: idCardData.mime,
                    receipts: receiptsArray
                });

                const res = await fetch(googleScriptUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    body: payload
                });
                const data = await res.json();

                if (loadingOverlay) loadingOverlay.style.display = 'none';

                if (data.result === 'success' && data.trackingCode) {
                    const now = new Date();
                    const formattedDate = now.getDate().toString().padStart(2, '0') + '/' + 
                                          (now.getMonth() + 1).toString().padStart(2, '0') + '/' + 
                                          now.getFullYear();

                    document.getElementById('rcptDate').innerText = formattedDate;
                    document.getElementById('rcptSender').innerText = sender || 'دیاری نەکراوە';
                    document.getElementById('rcptReceiver').innerText = receiver || 'دیاری نەکراوە';
                    document.getElementById('rcptPhone').innerText = phone || 'دیاری نەکراوە';
                    document.getElementById('rcptAmount').innerText = amount || '0';
                    document.getElementById('rcptTrackingCode').innerText = data.trackingCode;

                    const receiptModal = document.getElementById('receiptModal');
                    if (receiptModal) receiptModal.style.display = 'flex';

                } else {
                    alert('لە کاتی پرۆسەکردنی داواکارییەکەدا هەڵەیەک ڕوویدا؛ تکایە دووبارە هەوڵ بدەوە.');
                    submitButton.disabled = false;
                }

            } catch (err) {
                console.error('خطأ في الاتصال:', err);
                if (loadingOverlay) loadingOverlay.style.display = 'none';
                alert('لە پەیوەندیکردن بە ڕاژەوە هەڵەیەک ڕوویدا؛ تکایە دووبارە هەوڵ بدەوە.');
                submitButton.disabled = false;
            }
        });
    }
});

function copyTrackingCode() {
    const code = document.getElementById('rcptTrackingCode')?.innerText || '';
    if (code) {
        navigator.clipboard.writeText(code).then(() => {
            alert('ژمارەی شوێنکەوتن کۆپی کرا: ' + code);
        }).catch(() => {
            alert('ژمارەی شوێنکەوتن: ' + code);
        });
    }
}

function saveOrShareReceipt() {
    const receiptElement = document.getElementById('receiptPaper');
    if (typeof html2canvas !== 'undefined' && receiptElement) {
        html2canvas(receiptElement, { scale: 2 }).then(canvas => {
            const link = document.createElement('a');
            link.download = 'Receipt_' + (document.getElementById('rcptTrackingCode')?.innerText || 'Order') + '.png';
            link.href = canvas.toDataURL('image/png');
            link.click();
        });
    } else {
        alert('وێنەکە ئامادە دەکرێت؛ تکایە دووبارە هەوڵ بدەوە.');
    }
}

function goToTrackingPage(e) {
    if (e) {
        if (e.preventDefault) e.preventDefault();
        if (e.stopPropagation) e.stopPropagation();
    }
    const trackingElem = document.getElementById('rcptTrackingCode');
    const trackingCode = trackingElem ? trackingElem.innerText.trim() : '';
    const targetUrl = 'track-order.html' + (trackingCode ? '?code=' + encodeURIComponent(trackingCode) : '');
    window.location.href = targetUrl;
    return false;
}
