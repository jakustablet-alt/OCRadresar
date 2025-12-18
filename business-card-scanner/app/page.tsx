'use client';

import { useState, useRef, useCallback } from 'react';
import Webcam from 'react-webcam';
import Tesseract from 'tesseract.js';
import { Camera, Save, RefreshCw, Loader2, User, Mail, Phone, Building, FileText } from 'lucide-react';

interface ContactData {
  name: string;
  email: string;
  phone: string;
  company: string;
  notes: string;
}

export default function Home() {
  const [isScanning, setIsScanning] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [contactData, setContactData] = useState<ContactData>({
    name: '',
    email: '',
    phone: '',
    company: '',
    notes: ''
  });
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');

  const webcamRef = useRef<Webcam>(null);

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      setImageSrc(imageSrc);
      setIsScanning(false);
      processImage(imageSrc);
    }
  }, [webcamRef]);

  const processImage = async (image: string) => {
    setIsProcessing(true);
    try {
      const result = await Tesseract.recognize(
        image,
        'eng+ces', // English and Czech
        {
          logger: m => console.log(m)
        }
      );
      
      const text = result.data.text;
      console.log('Recognized text:', text);
      parseContactInfo(text);
    } catch (err) {
      console.error(err);
      alert('Chyba při zpracování obrázku.');
    } finally {
      setIsProcessing(false);
    }
  };

  const parseContactInfo = (text: string) => {
    const lines = text.split('\n').filter(line => line.trim() !== '');
    
    let email = '';
    let phone = '';
    let possibleName = '';
    let company = '';

    // Simple heuristics
    const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/;
    const phoneRegex = /(\+?\d{1,4}[\s-]?)?(\(?\d{3}\)?[\s-]?)?[\d\s-]{9,}/; 

    for (const line of lines) {
      if (!email && emailRegex.test(line)) {
        const match = line.match(emailRegex);
        if (match) email = match[0];
      }
      if (!phone && phoneRegex.test(line) && line.replace(/\D/g, '').length > 6) {
        // Very basic phone check
        phone = line.trim();
      }
      // Assuming first non-empty line might be name if it's not email/phone
      if (!possibleName && !emailRegex.test(line) && !phoneRegex.test(line) && line.length > 3) {
        possibleName = line.trim();
      } else if (!company && !emailRegex.test(line) && !phoneRegex.test(line) && line.length > 3 && line !== possibleName) {
         // Second valid line might be company
         company = line.trim();
      }
    }

    setContactData({
      name: possibleName,
      email: email,
      phone: phone,
      company: company,
      notes: text // Save full text in notes for reference
    });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setContactData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    setSaveStatus('saving');
    try {
      const res = await fetch('/api/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contactData),
      });

      if (!res.ok) throw new Error('Failed to save');
      
      setSaveStatus('success');
      // Reset after 2 seconds
      setTimeout(() => {
        setSaveStatus('idle');
        setImageSrc(null);
        setContactData({ name: '', email: '', phone: '', company: '', notes: '' });
      }, 2000);
    } catch (error) {
      console.error(error);
      setSaveStatus('error');
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 font-sans text-gray-900">
      <header className="mb-6 text-center">
        <h1 className="text-3xl font-bold text-blue-600">Business Card Scanner</h1>
        <p className="text-gray-600">Naskenuj vizitku a ulož kontakt</p>
      </header>

      <main className="max-w-md mx-auto bg-white rounded-xl shadow-md overflow-hidden p-6">
        
        {/* Camera View */}
        {isScanning && (
          <div className="relative mb-4">
            <Webcam
              audio={false}
              ref={webcamRef}
              screenshotFormat="image/jpeg"
              videoConstraints={{ facingMode: "environment" }}
              className="w-full rounded-lg"
            />
            <button
              onClick={capture}
              className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-blue-600 text-white p-4 rounded-full shadow-lg hover:bg-blue-700 transition"
            >
              <Camera size={32} />
            </button>
            <button
              onClick={() => setIsScanning(false)}
              className="absolute top-2 right-2 bg-gray-800 text-white p-2 rounded-full opacity-50 hover:opacity-100"
            >
              X
            </button>
          </div>
        )}

        {/* Start Scan Button */}
        {!isScanning && !imageSrc && (
          <div className="text-center py-10 border-2 border-dashed border-gray-300 rounded-lg">
            <button
              onClick={() => setIsScanning(true)}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg shadow hover:bg-blue-700 flex items-center justify-center mx-auto gap-2"
            >
              <Camera size={20} />
              Skenovat vizitku
            </button>
          </div>
        )}

        {/* Processing State */}
        {isProcessing && (
          <div className="text-center py-10">
            <Loader2 className="animate-spin mx-auto text-blue-600 mb-2" size={48} />
            <p className="text-gray-600">Analyzuji obrázek...</p>
          </div>
        )}

        {/* Form View */}
        {!isScanning && !isProcessing && imageSrc && (
          <div className="space-y-4">
             <div className="relative h-48 w-full mb-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
               <img src={imageSrc} alt="Captured" className="w-full h-full object-cover rounded-lg opacity-50" />
               <button 
                onClick={() => { setImageSrc(null); setContactData({ name: '', email: '', phone: '', company: '', notes: '' }); }}
                className="absolute top-2 right-2 bg-white p-2 rounded-full shadow hover:bg-gray-100"
               >
                 <RefreshCw size={16} />
               </button>
             </div>

             <div className="space-y-3">
               <div>
                 <label className="block text-sm font-medium text-gray-700 flex items-center gap-1"><User size={14}/> Jméno</label>
                 <input
                   name="name"
                   value={contactData.name}
                   onChange={handleInputChange}
                   className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 bg-gray-50 border p-2"
                 />
               </div>
               <div>
                 <label className="block text-sm font-medium text-gray-700 flex items-center gap-1"><Building size={14}/> Společnost</label>
                 <input
                   name="company"
                   value={contactData.company}
                   onChange={handleInputChange}
                   className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 bg-gray-50 border p-2"
                 />
               </div>
               <div>
                 <label className="block text-sm font-medium text-gray-700 flex items-center gap-1"><Mail size={14}/> Email</label>
                 <input
                   name="email"
                   value={contactData.email}
                   onChange={handleInputChange}
                   className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 bg-gray-50 border p-2"
                 />
               </div>
               <div>
                 <label className="block text-sm font-medium text-gray-700 flex items-center gap-1"><Phone size={14}/> Telefon</label>
                 <input
                   name="phone"
                   value={contactData.phone}
                   onChange={handleInputChange}
                   className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 bg-gray-50 border p-2"
                 />
               </div>
               <div>
                 <label className="block text-sm font-medium text-gray-700 flex items-center gap-1"><FileText size={14}/> Poznámky (OCR text)</label>
                 <textarea
                   name="notes"
                   value={contactData.notes}
                   onChange={handleInputChange}
                   rows={3}
                   className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 bg-gray-50 border p-2"
                 />
               </div>
             </div>

             <button
               onClick={handleSave}
               disabled={saveStatus === 'saving' || saveStatus === 'success'}
               className={`w-full flex items-center justify-center gap-2 py-3 rounded-lg text-white font-semibold transition ${
                 saveStatus === 'success' ? 'bg-green-600' : saveStatus === 'error' ? 'bg-red-600' : 'bg-blue-600 hover:bg-blue-700'
               }`}
             >
               {saveStatus === 'saving' && <Loader2 className="animate-spin" />}
               {saveStatus === 'success' && 'Uloženo!'}
               {saveStatus === 'error' && 'Chyba při ukládání'}
               {saveStatus === 'idle' && <><Save size={20} /> Uložit kontakt</>}
             </button>
             
             {saveStatus === 'success' && (
               <p className="text-center text-sm text-green-600 mt-2">Kontakt byl uložen a zařazen do fronty synchronizace.</p>
             )}
          </div>
        )}
      </main>
    </div>
  );
}
