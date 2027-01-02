import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { BrowserRouter, Link, NavLink, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Activity, ArrowRight, Building2, ChevronDown, ChevronRight, FileText,
  Bookmark, Heart, MapPin, Menu, Minus, PackageCheck, Pill, Plus, Search,
  Lock, ShieldCheck, ShoppingBag, Sparkles, Trash2, UserRound, X
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import './App.css';

type Product = {
  id: string;
  name: string;
  brand: string;
  strength: string;
  category: string;
  prescription: boolean;
  description: string;
  shortDescription?: string;
  price: number | null;
  art: string;
  tag?: string;
  imageUrl?: string;
  imageSourceUrl?: string;
  frontImageUrl?: string;
  backImageUrl?: string;
  frontImageVerified?: boolean;
  backImageVerified?: boolean;
  frontImageSourceUrl?: string;
  backImageSourceUrl?: string;
  composition?: string;
  excipients?: string;
  manufacturer?: string;
  labelSourceUrl?: string;
  indicativePriceMin?: number;
  indicativePriceMax?: number;
  indicativeMrp?: number;
  pricePackLabel?: string;
  priceSourceUrl?: string;
  priceSourceNote?: string;
  priceCheckedAt?: string;
  unitRequestAllowed?: boolean;
  unitRequestMax?: number;
  unitLabel?: string;
  unitPriceMin?: number;
  unitPriceMax?: number;
  unitRequestNote?: string;
};
type CartLine = Product & { quantity: number; purchaseUnit: 'pack' | 'unit' };

// Symptom terms are discovery shortcuts only. They never diagnose or recommend treatment.
const SEARCH_INTENTS: { terms: string[]; category: string; label: string }[] = [
  { terms: ['fever', 'temperature', 'high temperature', 'bukhar', 'बुखार', 'taap', 'ताप'], category: 'Fever & pain', label: 'Fever' },
  { terms: ['headache', 'head ache', 'migraine', 'body pain', 'body ache', 'toothache', 'दर्द', 'dokhedukhi', 'डोकेदुखी'], category: 'Fever & pain', label: 'Pain' },
  { terms: ['cold', 'common cold', 'sardi', 'सर्दी', 'नाक वाहणे', 'runny nose', 'sneezing', 'blocked nose', 'nasal congestion'], category: 'Cold & allergy', label: 'Cold & allergy' },
  { terms: ['cough', 'khansi', 'खांसी', 'khokla', 'खोकला', 'sore throat', 'throat irritation'], category: 'Cold & allergy', label: 'Cough & throat' },
  { terms: ['acidity', 'heartburn', 'gas', 'bloating', 'indigestion', 'अपच', 'amlapitta', 'आम्लपित्त'], category: 'Digestive health', label: 'Digestive health' },
  { terms: ['loose motion', 'diarrhoea', 'diarrhea', 'dehydration', 'electrolyte', 'ors'], category: 'Digestive health', label: 'Hydration & digestive health' },
  { terms: ['vitamin', 'nutrition', 'supplement', 'weakness'], category: 'Wellness', label: 'Wellness' },
  { terms: ['rash', 'skin', 'hair', 'itching'], category: 'Skin & hair', label: 'Skin & hair' },
  { terms: ['wound', 'cut', 'bandage', 'first aid'], category: 'Everyday care', label: 'Everyday care' }
];

function matchesCatalogueSearch(product: Product, query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;
  const searchable = [product.name, product.brand, product.category, product.strength, product.description, product.composition || '', product.excipients || '', product.manufacturer || ''].join(' ').toLowerCase();
  if (searchable.includes(normalized)) return true;
  const tokens = normalized.split(/\s+/).filter(token => token.length > 1);
  if (tokens.some(token => searchable.includes(token))) return true;
  return SEARCH_INTENTS.some(intent => intent.category.toLowerCase() === product.category.toLowerCase() && intent.terms.some(term => normalized.includes(term)));
}

function getSearchIntentLabel(query: string): string | null {
  const normalized = query.trim().toLowerCase();
  return SEARCH_INTENTS.find(intent => intent.terms.some(term => normalized.includes(term)))?.label || null;
}

function getProductSummary(product: Product): string {
  if (product.shortDescription) return product.shortDescription;
  if (product.composition) return `${product.strength} · Composition source linked; exact retail pack verification pending.`;
  return `${product.strength} · Composition, exact pack and label source pending verification.`;
}

const PRODUCTS: Product[] = [
  { id: 'crocin-advance-1', name: "Crocin Advance", brand: "Haleon", strength: "500 mg · Tablet", category: "Fever & pain", prescription: false, description: "Demo catalogue listing. Verify the exact pack, expiry and suitability with a registered pharmacist before use.", shortDescription: "Paracetamol 500 mg tablet · manufacturer pack reference and label source linked.", price: null, art: 'art-coral', tag: 'Everyday essential', imageUrl: 'https://i-cf65.ch-static.com/content/dam/cf-consumer-healthcare/panadol-reborn/en_IN/product-detail/180x219/Crocin-Advance-Pack_20May222.png?auto=format', imageSourceUrl: 'https://www.crocin.com/crocin-products-for-adult/crocin-advance-tablets/', frontImageUrl: 'https://i-cf65.ch-static.com/content/dam/cf-consumer-healthcare/panadol-reborn/en_IN/product-detail/180x219/Crocin-Advance-Pack_20May222.png?auto=format', frontImageSourceUrl: 'https://www.crocin.com/crocin-products-for-adult/crocin-advance-tablets/', composition: 'Each uncoated tablet contains Paracetamol IP 500 mg.', labelSourceUrl: 'https://www.crocin.com/content/dam/cf-consumer-healthcare/panadol/en_in/adult/productshots/pdfs/Crocin%20advance.pdf' , indicativePriceMin: 13.2, indicativePriceMax: 16.5, indicativeMrp: 16.5, pricePackLabel: "15-tablet strip", priceSourceUrl: "https://pharmeasy.in/online-medicine-order/crocin-advance-500mg-strip-of-15-tablets-42306", priceSourceNote: "PharmEasy listing observed at ₹13.20; listed MRP ₹16.50.", priceCheckedAt: "2027-01-02", unitRequestAllowed: true, unitLabel: "tablet", unitPriceMin: 0.87, unitPriceMax: 1.13, unitRequestNote: "Small quantity is a request only. A registered pharmacist must confirm whether dispensing individual tablets from the original strip is permitted and appropriate."},
  { id: 'dolo-650-2', name: "Dolo 650", brand: "Micro Labs", strength: "650 mg · Tablet", category: "Fever & pain", prescription: false, description: "Dolo 650 is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", shortDescription: "Paracetamol 650 mg tablet · exact pack photo and manufacturer label verification pending.", price: null, art: 'art-blue', tag: 'Everyday essential' , indicativePriceMin: 25, indicativePriceMax: 32.28, indicativeMrp: 32.28, pricePackLabel: "15-tablet strip", priceSourceUrl: "https://www.1mg.com/drugs/Dolo-Tablet-74467", priceSourceNote: "1mg listing observed at ₹25; MRP ₹32.28. Pack: 15 tablets.", priceCheckedAt: "2027-01-02"},
  { id: 'calpol-500-3', name: "Calpol 500", brand: "GSK", strength: "500 mg · Tablet", category: "Fever & pain", prescription: false, description: "Demo catalogue listing. Verify the exact pack, expiry and suitability with a registered pharmacist before use.", shortDescription: "Paracetamol 500 mg tablet · composition source linked; pack photo pending.", price: null, art: 'art-lilac', tag: 'Everyday essential', composition: 'Each uncoated tablet contains Paracetamol IP 500 mg.', excipients: 'Maize starch, pregelatinized starch, methylparaben, magnesium stearate and purified water (evaporates during processing), as listed for Calpol 500 in the manufacturer product information.', manufacturer: 'GlaxoSmithKline Pharmaceuticals Limited', labelSourceUrl: 'https://india-pharma.gsk.com/media/3g4mchgd/calpol-tablets-oral-suspension-and-paediatric-drops.pdf' , indicativePriceMin: 11.48, indicativePriceMax: 14.35, indicativeMrp: 14.35, pricePackLabel: "15-tablet strip", priceSourceUrl: "https://india-pharma.gsk.com/media/o2qfyufn/trade-circular-revised-mrp.pdf", priceSourceNote: "PharmEasy listing observed at ₹11.48; listed MRP ₹14.35. Pack: 15 tablets.", priceCheckedAt: "2027-01-02", unitRequestAllowed: true, unitLabel: "tablet", unitPriceMin: 0.77, unitPriceMax: 0.97, unitRequestNote: "Small quantity is a request only. Pharmacy must confirm dispensing rules and suitability."},
  { id: 'paracetamol-4', name: "Paracetamol", brand: "Generic", strength: "500 mg · Tablet", category: "Fever & pain", prescription: false, description: "Paracetamol is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", shortDescription: "Generic paracetamol 500 mg tablet listing · manufacturer and pack not yet verified.", price: null, art: 'art-mint', tag: 'Everyday essential' },
  { id: 'ibugesic-plus-5', name: "Ibugesic Plus", brand: "Cipla", strength: "Ibuprofen 400 mg + Paracetamol 325 mg · Tablet", category: "Fever & pain", prescription: false, description: "Ibugesic Plus is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", shortDescription: "Ibuprofen + paracetamol tablet listing · exact strength and pack details pending.", price: null, art: 'art-yellow', tag: 'Everyday essential' , indicativePriceMin: 30.7, indicativePriceMax: 41.49, indicativeMrp: 41.49, pricePackLabel: "20-tablet strip", priceSourceUrl: "https://pharmeasy.in/online-medicine-order/ibugesic-plus-tab-20-s-206913", priceSourceNote: "PharmEasy listing observed at ₹30.70; listed MRP ₹41.49. Pack: 20 tablets.", priceCheckedAt: "2027-01-02"},
  { id: 'combiflam-6', name: "Combiflam", brand: "Sanofi", strength: "Ibuprofen 400 mg + Paracetamol 325 mg · Tablet", category: "Fever & pain", prescription: false, description: "Demo catalogue listing. Verify the exact pack, expiry and suitability with a registered pharmacist before use.", shortDescription: "Ibuprofen 400 mg + paracetamol 325 mg tablet · composition source linked.", price: null, art: 'art-sage', tag: 'Everyday essential', composition: 'Each uncoated tablet contains Ibuprofen IP 400 mg and Paracetamol IP 325 mg.', manufacturer: 'Sanofi India Limited', labelSourceUrl: 'https://www.sanofi.com/assets/countries/india/docs/consumer-healthcare/for-healthcare-professionals/products-information/Combiflam-Tablets-API-Nov-2024.pdf' , indicativePriceMin: 42.51, indicativePriceMax: 57.45, indicativeMrp: 57.45, pricePackLabel: "20-tablet strip", priceSourceUrl: "https://pharmeasy.in/medicines/combiflam-strip-of-20-tablets-24074/", priceSourceNote: "PharmEasy listing observed at ₹42.51; listed MRP ₹57.45. Pack: 20 tablets.", priceCheckedAt: "2027-01-02"},
  { id: 'volini-gel-7', name: "Volini Gel", brand: "Sun Pharma", strength: "30 g tube", category: "Fever & pain", prescription: false, description: "Demo catalogue listing. Verify exact pack size, formulation and suitability with a registered pharmacist before use.", shortDescription: "Topical gel listing · manufacturer-reported ingredients shown on product details.", price: null, art: 'art-coral', tag: 'Everyday essential', composition: 'The manufacturer lists Methyl Salicylate IP, Diclofenac Diethylamine IP, Linseed Oil BP and Menthol IP. Exact quantities depend on the pack/formulation and are not inferred here.', manufacturer: 'Sun Pharmaceutical Industries Limited', labelSourceUrl: 'https://volini.com/volini-gel/' , indicativePriceMin: 132, indicativePriceMax: 176, indicativeMrp: 176, pricePackLabel: "30 g tube", priceSourceUrl: "https://pharmeasy.in/health-care/products/volini-pain-relief-gel-tube-of-30-g-22730", priceSourceNote: "PharmEasy 30 g tube observed at ₹132; listed MRP ₹176.", priceCheckedAt: "2027-01-02"},
  { id: 'moov-spray-8', name: "Moov Spray", brand: "Reckitt", strength: "Pain relief spray · Pack details vary", category: "Fever & pain", prescription: false, description: "Moov Spray is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-blue', tag: 'Everyday essential' },
  { id: 'diclofenac-gel-9', name: "Diclofenac Gel", brand: "Generic", strength: "Topical gel · Pack details vary", category: "Fever & pain", prescription: false, description: "Diclofenac Gel is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-lilac' },
  { id: 'naproxen-10', name: "Naproxen", brand: "Generic", strength: "250 mg · Tablet", category: "Prescription", prescription: true, description: "Naproxen is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-mint', tag: 'Prescription' },
  { id: 'meftal-spas-11', name: "Meftal-Spas", brand: "Blue Cross", strength: "Tablet · Pack details vary", category: "Prescription", prescription: true, description: "Meftal-Spas is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-yellow', tag: 'Prescription' },
  { id: 'zerodol-p-12', name: "Zerodol-P", brand: "Ipca", strength: "Tablet · Pack details vary", category: "Prescription", prescription: true, description: "Zerodol-P is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-sage', tag: 'Prescription' },
  { id: 'cetirizine-13', name: "Cetirizine", brand: "Generic", strength: "10 mg · Tablet", category: "Cold & allergy", prescription: false, description: "Cetirizine is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-coral' },
  { id: 'okacet-14', name: "Okacet", brand: "Cipla", strength: "10 mg · Tablet", category: "Cold & allergy", prescription: false, description: "Demo catalogue listing. Verify the exact pack, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-blue', composition: 'Each tablet contains Cetirizine Hydrochloride IP 10 mg.', manufacturer: 'Cipla Limited (brand owner; check the exact pack for manufacturing details).', labelSourceUrl: 'https://www.cipla.com/generic-product-list' , indicativePriceMin: 14.64, indicativePriceMax: 20.05, indicativeMrp: 20.05, pricePackLabel: "10-tablet strip", priceSourceUrl: "https://pharmeasy.in/online-medicine-order/new-okacet-10mg-strip-of-10-tablets-228767", priceSourceNote: "PharmEasy listing observed at ₹14.64; listed MRP ₹20.05. Pack: 10 tablets.", priceCheckedAt: "2027-01-02"},
  { id: 'allegra-120-15', name: "Allegra 120", brand: "Sanofi", strength: "120 mg · Tablet", category: "Cold & allergy", prescription: false, description: "Allegra 120 is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-lilac' },
  { id: 'levocetirizine-16', name: "Levocetirizine", brand: "Generic", strength: "5 mg · Tablet", category: "Cold & allergy", prescription: false, description: "Levocetirizine is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-mint' },
  { id: 'montair-lc-17', name: "Montair-LC", brand: "Cipla", strength: "Tablet · Pack details vary", category: "Prescription", prescription: true, description: "Montair-LC is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-yellow', tag: 'Prescription' },
  { id: 'sinarest-18', name: "Sinarest", brand: "Centaur", strength: "Tablet · Pack details vary", category: "Cold & allergy", prescription: false, description: "Sinarest is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-sage' },
  { id: 'vicks-action-500-19', name: "Vicks Action 500", brand: "P&G", strength: "Tablet · Pack details vary", category: "Cold & allergy", prescription: false, description: "Vicks Action 500 is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-coral' },
  { id: 'nasivion-20', name: "Nasivion", brand: "Procter & Gamble", strength: "Nasal drops · Pack details vary", category: "Cold & allergy", prescription: false, description: "Nasivion is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-blue' },
  { id: 'otrivin-21', name: "Otrivin", brand: "Haleon", strength: "Nasal spray · Pack details vary", category: "Cold & allergy", prescription: false, description: "Otrivin is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-lilac' },
  { id: 'benadryl-cough-syrup-22', name: "Benadryl Cough Syrup", brand: "Johnson & Johnson", strength: "Syrup · Pack details vary", category: "Cold & allergy", prescription: false, description: "Benadryl Cough Syrup is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-mint' },
  { id: 'ambroxol-23', name: "Ambroxol", brand: "Generic", strength: "30 mg · Tablet", category: "Prescription", prescription: true, description: "Ambroxol is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-yellow', tag: 'Prescription' },
  { id: 'asthalin-inhaler-24', name: "Asthalin Inhaler", brand: "Cipla", strength: "Inhaler · Pack details vary", category: "Prescription", prescription: true, description: "Asthalin Inhaler is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-sage', tag: 'Prescription' },
  { id: 'digene-25', name: "Digene", brand: "Abbott", strength: "Orange flavour · 15 chewable tablets", category: "Digestive health", prescription: false, description: "Demo catalogue listing. Verify flavour, pack size, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-coral', composition: 'Each uncoated chewable tablet contains Dried Aluminium Hydroxide Gel IP 300 mg, Magnesium Aluminium Silicate Hydrate IP 50 mg, Magnesium Hydroxide IP 25 mg and Simethicone IP 25 mg.', manufacturer: 'Abbott India Limited', labelSourceUrl: 'https://www.abbott.in/products/d.html' , indicativePriceMin: 22.27, indicativePriceMax: 30.1, indicativeMrp: 30.1, pricePackLabel: "15-chewable-tablet strip", priceSourceUrl: "https://pharmeasy.in/health-care/products/digene-tablets-orange-flavour-for-acidity-gas-relief-856", priceSourceNote: "PharmEasy listing observed at ₹22.27; listed MRP ₹30.10. Orange flavour, 15 tablets.", priceCheckedAt: "2027-01-02", unitRequestAllowed: true, unitLabel: "chewable tablet", unitPriceMin: 1.47, unitPriceMax: 2.01, unitRequestNote: "Request 1–3 only; pharmacy confirms the pack, strip integrity and whether individual-unit dispensing is permitted."},
  { id: 'gelusil-26', name: "Gelusil", brand: "Pfizer", strength: "Antacid · Chewable tablets", category: "Digestive health", prescription: false, description: "Gelusil is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-blue' },
  { id: 'eno-27', name: "ENO", brand: "Haleon", strength: "Regular · 5 g sachet", category: "Digestive health", prescription: false, description: "ENO is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-lilac' , indicativePriceMin: 8.4, indicativePriceMax: 10, indicativeMrp: 10, pricePackLabel: "5 g sachet", priceSourceUrl: "https://pharmeasy.in/health-care/products/eno-fruit-salt-regular-sachet-5-gm-45551", priceSourceNote: "PharmEasy listing observed at ₹8.40; listed MRP ₹10.00. Regular 5 g sachet.", priceCheckedAt: "2027-01-02", unitRequestAllowed: true, unitLabel: "sealed sachet", unitPriceMin: 8.4, unitPriceMax: 10, unitRequestNote: "This is a sealed, individually packed sachet request—not a split powder pack."},
  { id: 'pantoprazole-28', name: "Pantoprazole", brand: "Generic", strength: "40 mg · Tablet", category: "Prescription", prescription: true, description: "Pantoprazole is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-mint', tag: 'Prescription' },
  { id: 'pan-d-29', name: "Pan-D", brand: "Alkem", strength: "Capsule · Pack details vary", category: "Prescription", prescription: true, description: "Pan-D is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-yellow', tag: 'Prescription' },
  { id: 'rantac-30', name: "Rantac", brand: "J.B. Chemicals", strength: "Tablet · Pack details vary", category: "Prescription", prescription: true, description: "Rantac is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-sage', tag: 'Prescription' },
  { id: 'ors-powder-31', name: "ORS Powder", brand: "Liveasy Wellness", strength: "20.5 g · Sachet", category: "Digestive health", prescription: false, description: "ORS Powder is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-coral' },
  { id: 'electral-32', name: "Electral", brand: "FDC", strength: "ORS powder · 21.8 g sachet", category: "Digestive health", prescription: false, description: "Manufacturer product imagery shows Electral ORS sachets in 21.8 g and 4.4 g sizes. Confirm the exact pack size and label on the supplied product before purchase.", price: null, art: 'art-blue' , indicativePriceMin: 20, indicativePriceMax: 23.2, indicativeMrp: 23.2, pricePackLabel: "21.8 g sachet", priceSourceUrl: "https://www.1mg.com/otc/electral-powder-for-replenishing-body-fluids-electrolytes-for-stomach-care-otc135154", priceSourceNote: "1mg listing observed at ₹20; listed MRP ₹23.20. Exact 21.8 g sachet only.", priceCheckedAt: "2027-01-02", unitRequestAllowed: true, unitLabel: "sealed sachet", unitPriceMin: 19, unitPriceMax: 23.2, unitRequestNote: "This is a sealed, individually packed sachet request—not a split powder pack."},
  { id: 'isabgol-33', name: "Isabgol", brand: "Generic", strength: "Psyllium husk · Pack details vary", category: "Digestive health", prescription: false, description: "Isabgol is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-lilac' },
  { id: 'lactulose-solution-34', name: "Lactulose Solution", brand: "Generic", strength: "Solution · Pack details vary", category: "Prescription", prescription: true, description: "Lactulose Solution is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-mint', tag: 'Prescription' },
  { id: 'enterogermina-35', name: "Enterogermina", brand: "Sanofi", strength: "Oral suspension · Vials", category: "Digestive health", prescription: false, description: "Enterogermina is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-yellow' },
  { id: 'loperamide-36', name: "Loperamide", brand: "Generic", strength: "2 mg · Capsule", category: "Prescription", prescription: true, description: "Loperamide is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-sage', tag: 'Prescription' },
  { id: 'evion-400-37', name: "Evion 400", brand: "P&G Health", strength: "400 mg · Softgel capsule", category: "Wellness", prescription: false, description: "Demo catalogue listing. Verify the exact pack, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-coral', imageUrl: 'https://www.delmeds.com/cdn/shop/files/Evion_400_Vitamin_E_Capsule_New.jpg', imageSourceUrl: 'https://www.evion.in/vitamin-e-products/evion-400mg-capsule', composition: 'Each soft gelatin capsule contains Tocopheryl Acetate IP 400 mg.', excipients: 'Arachis oil IP; capsule shell ingredients include gelatin, glycerine, sorbitol solution, methylparaben, propylparaben and approved colours as described in the patient information leaflet.', manufacturer: 'Marketed by Procter & Gamble Health Limited; check the physical pack for the manufacturing site.', labelSourceUrl: 'https://www.evion.in/prescribing-information' },
  { id: 'celin-500-38', name: "Celin 500", brand: "Koye", strength: "500 mg · Tablet", category: "Wellness", prescription: false, description: "Celin 500 is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-blue', imageUrl: 'https://egmedi.com/storage/product_media/Celin-New-500-mg-1691820013-10070144-1.jpg', imageSourceUrl: 'https://egmedi.com/category/otc/new-celin-500-tablet' },
  { id: 'limcee-39', name: "Limcee", brand: "Abbott", strength: "500 mg · Chewable tablet", category: "Wellness", prescription: false, description: "Limcee is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-lilac' },
  { id: 'becosules-40', name: "Becosules", brand: "Pfizer", strength: "Capsule · Pack details vary", category: "Wellness", prescription: false, description: "Becosules is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-mint' },
  { id: 'neurobion-forte-41', name: "Neurobion Forte", brand: "P&G Health", strength: "Tablet · Pack details vary", category: "Wellness", prescription: false, description: "Neurobion Forte is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-yellow' },
  { id: 'shelcal-500-42', name: "Shelcal 500", brand: "Torrent", strength: "Calcium + vitamin D3 · Tablet", category: "Wellness", prescription: false, description: "Shelcal 500 is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-sage' },
  { id: 'uprise-d3-43', name: "Uprise-D3", brand: "Alkem", strength: "Vitamin D3 · Pack details vary", category: "Wellness", prescription: false, description: "Uprise-D3 is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-coral' },
  { id: 'zincovit-44', name: "Zincovit", brand: "Apex", strength: "Multivitamin · Tablet", category: "Wellness", prescription: false, description: "Zincovit is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-blue' },
  { id: 'supradyn-45', name: "Supradyn", brand: "Bayer", strength: "Multivitamin · Tablet", category: "Wellness", prescription: false, description: "Supradyn is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-lilac' },
  { id: 'health-ok-46', name: "Health OK", brand: "Mankind", strength: "Multivitamin · Tablet", category: "Wellness", prescription: false, description: "Health OK is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-mint' },
  { id: 'iron-folic-acid-47', name: "Iron Folic Acid", brand: "Generic", strength: "Tablet · Pack details vary", category: "Wellness", prescription: false, description: "Iron Folic Acid is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-yellow' },
  { id: 'revital-h-48', name: "Revital H", brand: "Sun Pharma", strength: "Multivitamin · Capsule", category: "Wellness", prescription: false, description: "Revital H is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-sage' },
  { id: 'dettol-antiseptic-liquid-49', name: "Dettol Antiseptic Liquid", brand: "Reckitt", strength: "Liquid · Pack details vary", category: "Everyday care", prescription: false, description: "Dettol Antiseptic Liquid is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-coral' },
  { id: 'savlon-antiseptic-50', name: "Savlon Antiseptic", brand: "ITC", strength: "Liquid · Pack details vary", category: "Everyday care", prescription: false, description: "Savlon Antiseptic is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-blue' },
  { id: 'cotton-roll-51', name: "Cotton Roll", brand: "Generic", strength: "Absorbent cotton · Roll", category: "Everyday care", prescription: false, description: "Cotton Roll is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-lilac' },
  { id: 'sterile-gauze-52', name: "Sterile Gauze", brand: "Generic", strength: "Sterile dressing · Pack", category: "Everyday care", prescription: false, description: "Sterile Gauze is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-mint' },
  { id: 'adhesive-bandages-53', name: "Adhesive Bandages", brand: "Band-Aid", strength: "Assorted · Pack", category: "Everyday care", prescription: false, description: "Adhesive Bandages is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-yellow' },
  { id: 'micropore-tape-54', name: "Micropore Tape", brand: "3M", strength: "Medical tape · Roll", category: "Everyday care", prescription: false, description: "Micropore Tape is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-sage' },
  { id: 'hand-sanitizer-55', name: "Hand Sanitizer", brand: "Generic", strength: "Alcohol hand rub · Bottle", category: "Everyday care", prescription: false, description: "Hand Sanitizer is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-coral' },
  { id: 'digital-thermometer-56', name: "Digital Thermometer", brand: "Dr. Morepen", strength: "Digital · 1 unit", category: "Everyday care", prescription: false, description: "Digital Thermometer is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-blue' },
  { id: 'hot-water-bag-57', name: "Hot Water Bag", brand: "Generic", strength: "Reusable · 1 unit", category: "Everyday care", prescription: false, description: "Hot Water Bag is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-lilac' },
  { id: 'face-mask-58', name: "Face Mask", brand: "Generic", strength: "Disposable · Pack", category: "Everyday care", prescription: false, description: "Face Mask is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-mint' },
  { id: 'adult-diapers-59', name: "Adult Diapers", brand: "Friends", strength: "Absorbent care · Pack", category: "Everyday care", prescription: false, description: "Adult Diapers is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-yellow' },
  { id: 'baby-wipes-60', name: "Baby Wipes", brand: "Himalaya", strength: "Gentle wipes · Pack", category: "Everyday care", prescription: false, description: "Baby Wipes is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-sage' },
  { id: 'cetaphil-gentle-cleanser-61', name: "Cetaphil Gentle Cleanser", brand: "Galderma", strength: "Cleanser · Pack details vary", category: "Skin & hair", prescription: false, description: "Cetaphil Gentle Cleanser is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-coral' },
  { id: 'moisturex-cream-62', name: "Moisturex Cream", brand: "Ranbaxy", strength: "Moisturising cream · Pack", category: "Skin & hair", prescription: false, description: "Moisturex Cream is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-blue' },
  { id: 'boroline-63', name: "Boroline", brand: "G.D. Pharmaceuticals", strength: "Antiseptic cream · Pack", category: "Skin & hair", prescription: false, description: "Boroline is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-lilac' },
  { id: 'soframycin-64', name: "Soframycin", brand: "Sanofi", strength: "Skin cream · Pack details vary", category: "Prescription", prescription: true, description: "Soframycin is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-mint', tag: 'Prescription' },
  { id: 'clotrimazole-cream-65', name: "Clotrimazole Cream", brand: "Generic", strength: "1% · Topical cream", category: "Prescription", prescription: true, description: "Clotrimazole Cream is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-yellow', tag: 'Prescription' },
  { id: 'calamine-lotion-66', name: "Calamine Lotion", brand: "Generic", strength: "Lotion · Pack details vary", category: "Skin & hair", prescription: false, description: "Calamine Lotion is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-sage' },
  { id: 'ketoconazole-shampoo-67', name: "Ketoconazole Shampoo", brand: "Generic", strength: "2% · Shampoo", category: "Prescription", prescription: true, description: "Ketoconazole Shampoo is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-coral', tag: 'Prescription' },
  { id: 'nizoral-shampoo-68', name: "Nizoral Shampoo", brand: "Janssen", strength: "2% · Shampoo", category: "Prescription", prescription: true, description: "Nizoral Shampoo is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-blue', tag: 'Prescription' },
  { id: 'candid-dusting-powder-69', name: "Candid Dusting Powder", brand: "Glenmark", strength: "Dusting powder · Pack", category: "Skin & hair", prescription: false, description: "Candid Dusting Powder is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-lilac' },
  { id: 'boroplus-70', name: "BoroPlus", brand: "Emami", strength: "Antiseptic cream · Pack", category: "Skin & hair", prescription: false, description: "BoroPlus is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-mint' },
  { id: 'apollo-first-aid-kit-71', name: "Apollo First Aid Kit", brand: "Apollo Pharmacy", strength: "First-aid kit · 1 count", category: "First aid", prescription: false, description: "Apollo First Aid Kit is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-yellow', imageUrl: 'https://asset.sastasundar.com/incom/images/product/Healthbuddy-First-Aid-Kit-1503741659-10020283.jpg', imageSourceUrl: 'https://sastasundar.com/order-otc/healthbuddy-first-aid-kit-kttrka' },
  { id: 'burnol-cream-72', name: "Burnol Cream", brand: "Dr. Morepen", strength: "Topical cream · Pack", category: "First aid", prescription: false, description: "Burnol Cream is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-sage' },
  { id: 'betadine-solution-73', name: "Betadine Solution", brand: "Win-Medicare", strength: "Povidone iodine · Solution", category: "First aid", prescription: false, description: "Betadine Solution is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-coral' },
  { id: 'betadine-ointment-74', name: "Betadine Ointment", brand: "Win-Medicare", strength: "Povidone iodine · Ointment", category: "First aid", prescription: false, description: "Betadine Ointment is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-blue' },
  { id: 'elastic-crepe-bandage-75', name: "Elastic Crepe Bandage", brand: "Generic", strength: "Compression bandage · Roll", category: "First aid", prescription: false, description: "Elastic Crepe Bandage is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-lilac' },
  { id: 'eye-wash-76', name: "Eye Wash", brand: "Generic", strength: "Sterile eye wash · Bottle", category: "First aid", prescription: false, description: "Eye Wash is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-mint' },
  { id: 'antiseptic-wipes-77', name: "Antiseptic Wipes", brand: "Generic", strength: "Individually packed · Pack", category: "First aid", prescription: false, description: "Antiseptic Wipes is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-yellow' },
  { id: 'surgical-gloves-78', name: "Surgical Gloves", brand: "Generic", strength: "Disposable · Pair", category: "First aid", prescription: false, description: "Surgical Gloves is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-sage' },
  { id: 'digital-bp-monitor-79', name: "Digital BP Monitor", brand: "Dr. Morepen", strength: "Automatic · 1 unit", category: "First aid", prescription: false, description: "Digital BP Monitor is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-coral' },
  { id: 'pulse-oximeter-80', name: "Pulse Oximeter", brand: "Dr. Morepen", strength: "Finger-tip · 1 unit", category: "First aid", prescription: false, description: "Pulse Oximeter is a demo catalogue listing. Check the exact pack, ingredients, expiry and suitability with a registered pharmacist before use.", price: null, art: 'art-blue' },
  { id: 'amoxicillin-81', name: "Amoxicillin", brand: "Generic", strength: "250 mg · Capsule", category: "Prescription", prescription: true, description: "Amoxicillin is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-lilac', tag: 'Prescription' },
  { id: 'azithromycin-82', name: "Azithromycin", brand: "Generic", strength: "500 mg · Tablet", category: "Prescription", prescription: true, description: "Azithromycin is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-mint', tag: 'Prescription' },
  { id: 'cefixime-83', name: "Cefixime", brand: "Generic", strength: "200 mg · Tablet", category: "Prescription", prescription: true, description: "Cefixime is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-yellow', tag: 'Prescription' },
  { id: 'metformin-84', name: "Metformin", brand: "Generic", strength: "500 mg · Tablet", category: "Prescription", prescription: true, description: "Metformin is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-sage', tag: 'Prescription' },
  { id: 'amlodipine-85', name: "Amlodipine", brand: "Generic", strength: "5 mg · Tablet", category: "Prescription", prescription: true, description: "Amlodipine is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-coral', tag: 'Prescription' },
  { id: 'atorvastatin-86', name: "Atorvastatin", brand: "Generic", strength: "10 mg · Tablet", category: "Prescription", prescription: true, description: "Atorvastatin is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-blue', tag: 'Prescription' },
  { id: 'telmisartan-87', name: "Telmisartan", brand: "Generic", strength: "40 mg · Tablet", category: "Prescription", prescription: true, description: "Telmisartan is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-lilac', tag: 'Prescription' },
  { id: 'losartan-88', name: "Losartan", brand: "Generic", strength: "50 mg · Tablet", category: "Prescription", prescription: true, description: "Losartan is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-mint', tag: 'Prescription' },
  { id: 'thyroxine-89', name: "Thyroxine", brand: "Generic", strength: "25 mcg · Tablet", category: "Prescription", prescription: true, description: "Thyroxine is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-yellow', tag: 'Prescription' },
  { id: 'glimepiride-90', name: "Glimepiride", brand: "Generic", strength: "1 mg · Tablet", category: "Prescription", prescription: true, description: "Glimepiride is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-sage', tag: 'Prescription' },
  { id: 'gliclazide-91', name: "Gliclazide", brand: "Generic", strength: "60 mg · Tablet", category: "Prescription", prescription: true, description: "Gliclazide is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-coral', tag: 'Prescription' },
  { id: 'clopidogrel-92', name: "Clopidogrel", brand: "Generic", strength: "75 mg · Tablet", category: "Prescription", prescription: true, description: "Clopidogrel is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-blue', tag: 'Prescription' },
  { id: 'rosuvastatin-93', name: "Rosuvastatin", brand: "Generic", strength: "10 mg · Tablet", category: "Prescription", prescription: true, description: "Rosuvastatin is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-lilac', tag: 'Prescription' },
  { id: 'escitalopram-94', name: "Escitalopram", brand: "Generic", strength: "10 mg · Tablet", category: "Prescription", prescription: true, description: "Escitalopram is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-mint', tag: 'Prescription' },
  { id: 'sertraline-95', name: "Sertraline", brand: "Generic", strength: "50 mg · Tablet", category: "Prescription", prescription: true, description: "Sertraline is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-yellow', tag: 'Prescription' },
  { id: 'pregabalin-96', name: "Pregabalin", brand: "Generic", strength: "75 mg · Capsule", category: "Prescription", prescription: true, description: "Pregabalin is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-sage', tag: 'Prescription' },
  { id: 'ondansetron-97', name: "Ondansetron", brand: "Generic", strength: "4 mg · Tablet", category: "Prescription", prescription: true, description: "Ondansetron is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-coral', tag: 'Prescription' },
  { id: 'domperidone-98', name: "Domperidone", brand: "Generic", strength: "10 mg · Tablet", category: "Prescription", prescription: true, description: "Domperidone is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-blue', tag: 'Prescription' },
  { id: 'furosemide-99', name: "Furosemide", brand: "Generic", strength: "40 mg · Tablet", category: "Prescription", prescription: true, description: "Furosemide is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-lilac', tag: 'Prescription' },
  { id: 'salbutamol-100', name: "Salbutamol", brand: "Generic", strength: "2 mg · Tablet", category: "Prescription", prescription: true, description: "Salbutamol is listed as a prescription-only demo catalogue entry. Dispensing requires a valid prescription and review by a registered pharmacist.", price: null, art: 'art-mint', tag: 'Prescription' }
];

const categories = ['All items', 'Fever & pain', 'Cold & allergy', 'Digestive health', 'Wellness', 'Everyday care', 'Skin & hair', 'First aid', 'Prescription'];

function parseSavedIds(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((value): value is string => typeof value === 'string' && value.trim().length > 0))].slice(0, 200);
  } catch { return []; }
}

function readSavedIds(): string[] {
  try { return parseSavedIds(localStorage.getItem('medigo-saved-v1')); }
  catch { return []; }
}

function parseCart(raw: string | null): CartLine[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((value): CartLine[] => {
      if (!value || typeof value !== 'object') return [];
      const item = value as Record<string, unknown>;
      if (typeof item.id !== 'string' || !item.id.trim() || typeof item.name !== 'string' || !item.name.trim()) return [];
      if (typeof item.brand !== 'string' || typeof item.strength !== 'string' || typeof item.category !== 'string') return [];
      if (typeof item.prescription !== 'boolean' || typeof item.description !== 'string' || typeof item.art !== 'string') return [];
      const quantity = Number(item.quantity);
      if (!Number.isInteger(quantity) || quantity < 1) return [];
      const price = item.price === null || item.price === undefined ? null : Number(item.price);
      if (price !== null && (!Number.isFinite(price) || price < 0)) return [];
      const safeUrl = (candidate: unknown) => {
        if (typeof candidate !== 'string') return undefined;
        try { const url = new URL(candidate); return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined; }
        catch { return undefined; }
      };
      return [{
        id: item.id, name: item.name, brand: item.brand, strength: item.strength,
        category: item.category, prescription: item.prescription, description: item.description,
        price, art: item.art, tag: typeof item.tag === 'string' ? item.tag : undefined,
        imageUrl: safeUrl(item.imageUrl), imageSourceUrl: safeUrl(item.imageSourceUrl),
        quantity: Math.min(50, quantity), purchaseUnit: item.purchaseUnit === 'unit' ? 'unit' : 'pack',
        indicativePriceMin: typeof item.indicativePriceMin === 'number' ? item.indicativePriceMin : undefined,
        indicativePriceMax: typeof item.indicativePriceMax === 'number' ? item.indicativePriceMax : undefined,
        indicativeMrp: typeof item.indicativeMrp === 'number' ? item.indicativeMrp : undefined,
        pricePackLabel: typeof item.pricePackLabel === 'string' ? item.pricePackLabel : undefined,
        priceSourceUrl: safeUrl(item.priceSourceUrl),
        priceSourceNote: typeof item.priceSourceNote === 'string' ? item.priceSourceNote : undefined,
        unitRequestAllowed: item.unitRequestAllowed === true && item.prescription !== true,
        unitRequestMax: typeof item.unitRequestMax === 'number' ? Math.min(3,Math.max(0,item.unitRequestMax)) : 0,
        unitLabel: typeof item.unitLabel === 'string' ? item.unitLabel : undefined,
        unitPriceMin: typeof item.unitPriceMin === 'number' ? item.unitPriceMin : undefined,
        unitPriceMax: typeof item.unitPriceMax === 'number' ? item.unitPriceMax : undefined,
        unitRequestNote: typeof item.unitRequestNote === 'string' ? item.unitRequestNote : undefined,
priceCheckedAt: typeof item.priceCheckedAt === 'string' ? item.priceCheckedAt : undefined,
      }];
    });
  } catch { return []; }
}

function readCart(): CartLine[] {
  try { return parseCart(localStorage.getItem('medigo-cart-v2')); }
  catch { return []; }
}

function Brand() {
  return <Link to="/" className="brand" aria-label="MediGo home"><span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 40 40" role="presentation"><path d="M20 3.5 34 11.5v17L20 36.5 6 28.5v-17L20 3.5Z" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M10.5 20h5l3-7 4.2 14 3.2-7h4.1" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"/></svg></span><span>Medi<span>Go</span><small>CARE, CLOSER.</small></span></Link>;
}

function Header({ count, savedCount, query, setQuery, signedIn }: { count: number; savedCount: number; query: string; setQuery: (value: string) => void; signedIn: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  useEffect(() => { const onShortcut = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); searchInputRef.current?.focus(); } }; window.addEventListener('keydown', onShortcut); return () => window.removeEventListener('keydown', onShortcut); }, []);
  return <header className="site-header">
    <div className="header-top"><div className="header-inner">
      <Brand />
      <div className="location-pill"><MapPin size={15} /><span>Service area</span><strong>Coming soon</strong><ChevronDown size={14} /></div>
      <form className="header-search" onSubmit={e => { e.preventDefault(); navigate('/catalog'); }}>
        <Search size={18} /><input ref={searchInputRef} value={query} onChange={e => setQuery(e.target.value)} placeholder="Search symptoms, medicines, brands or ingredients" aria-label="Search catalogue" /><kbd>⌘ K</kbd>
      </form>
      <div className="header-actions">
        <Link className="saved-link" to="/saved" aria-label={`Saved items, ${savedCount}`}><Bookmark size={19}/><span>Saved</span>{savedCount > 0 && <b>{savedCount}</b>}</Link>
        <Link className="account-link" to={signedIn ? '/account' : '/login'}><UserRound size={19} /><span>{signedIn ? 'Account' : 'Sign in'}</span></Link>
        <Link className="cart-link" to="/cart" aria-label="Shopping cart"><ShoppingBag size={20} /><span>Cart</span>{count > 0 && <b>{count}</b>}</Link>
      </div>
      <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">{menuOpen ? <X /> : <Menu />}</button>
    </div></div>
    <nav className={`main-nav ${menuOpen ? 'nav-open' : ''}`}><div className="nav-inner">
      <NavLink to="/catalog">Medicines</NavLink><Link to="/catalog?category=Wellness">Wellness</Link><Link to="/catalog?category=Everyday%20care">Personal care</Link><Link to="/catalog?category=Prescription">Prescription medicines</Link><Link to="/#how-it-works">How MediGo works</Link><Link to="/partner/apply">For pharmacies</Link>
      <span className="nav-spacer" /><span className="nav-promise"><ShieldCheck size={15} /> Pharmacy-led fulfilment</span>
    </div></nav>
  </header>;
}

function ProductArt({ product }: { product: Product }) {
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => { setImageFailed(false); }, [product.id, product.frontImageUrl, product.imageUrl]);
  const frontImageUrl = product.frontImageVerified ? (product.frontImageUrl || product.imageUrl) : undefined;
  if (frontImageUrl && !imageFailed) return <div className="product-art product-photo-wrap"><img className="product-photo" src={frontImageUrl} alt={`${product.name} verified front pack`} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setImageFailed(true)} /></div>;
  return <div className="product-art pack-photo-pending" role="img" aria-label={`Verified front pack photo pending for ${product.name}`}>
    <div className="pack-pending-icon"><PackageCheck size={27}/></div>
    <strong>Front pack photo</strong>
    <span>Awaiting verified product image</span>
  </div>;
}

function ProductCardGallery({ product }: { product: Product }) {
  const [frontFailed, setFrontFailed] = useState(false);
  const [backFailed, setBackFailed] = useState(false);
  const frontUrl = product.frontImageVerified ? (product.frontImageUrl || product.imageUrl) : undefined;
  const backUrl = product.backImageVerified ? product.backImageUrl : undefined;
  return <div className="product-card-gallery" aria-label={`Front and back pack images for ${product.name}`}>
    <div className="product-card-image-slot">
      <span className="pack-side-label">FRONT</span>
      {frontUrl && !frontFailed
        ? <img src={frontUrl} alt={`${product.name} front of pack`} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFrontFailed(true)}/>
        : <div className="pack-slot-pending"><PackageCheck size={22}/><strong>Front photo</strong><small>Verification pending</small></div>}
    </div>
    <div className="product-card-image-slot">
      <span className="pack-side-label">BACK</span>
      {backUrl && !backFailed
        ? <img src={backUrl} alt={`${product.name} back label`} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBackFailed(true)}/>
        : <div className="pack-slot-pending"><FileText size={22}/><strong>Back label</strong><small>Verification pending</small></div>}
    </div>
    <div className="pack-gallery-status"><ShieldCheck size={11}/> Real pack photos only · no generated packaging</div>
  </div>;
}

function ProductCard({ product, onAdd, savedIds, onToggleSaved }: { product: Product; onAdd: (product: Product) => void; savedIds: string[]; onToggleSaved: (id: string) => void }) {
  const saved = savedIds.includes(product.id);
  return <article className="product-card">
    <div className="product-card-top">{product.tag && <span className={`product-tag ${product.prescription ? 'tag-rx' : ''}`}>{product.tag}</span>}<button className={`wish-button ${saved ? 'saved' : ''}`} onClick={() => onToggleSaved(product.id)} aria-label={saved ? 'Remove from saved items' : 'Save item'} aria-pressed={saved}><Heart size={17} fill={saved ? 'currentColor' : 'none'} /></button></div>
    <Link to={`/product/${product.id}`} className="product-art-link"><ProductCardGallery product={product} /></Link>
    <div className="product-info"><span className="product-brand">{product.brand}</span><Link to={`/product/${product.id}`} className="product-name">{product.name}</Link><span className="product-strength">{product.strength}</span><p className="product-summary">{getProductSummary(product)}</p>
      <div className="product-bottom"><div>{product.indicativePriceMin!==undefined&&product.indicativePriceMax!==undefined?<><strong className="indicative-price">₹{product.indicativePriceMin.toFixed(product.indicativePriceMin%1?1:0)}–₹{product.indicativePriceMax.toFixed(product.indicativePriceMax%1?1:0)}</strong><small>{product.pricePackLabel} · indicative range</small></>:<><strong className="price-pending">Price on request</strong><small>Confirmed by pharmacy</small></>}</div><button className="add-button" onClick={() => onAdd(product)} aria-label={`Add ${product.name} to basket`}><Plus size={18} /></button></div>
      {product.prescription && <div className="rx-note"><ShieldCheck size={13} /> Prescription required</div>}
    </div>
  </article>;
}


function Home({ onAdd, query, setQuery, savedIds, onToggleSaved, products }: { onAdd: (p: Product) => void; query: string; setQuery: (s: string) => void; savedIds: string[]; onToggleSaved: (id: string) => void; products: Product[] }) {
  const featured = products.slice(0, 8);
  const navigate = useNavigate();
  const quickSearches = ['Fever', 'Cold', 'Cough', 'Headache', 'Acidity', 'ORS'];
  const categoryCopy: Record<string,string> = {
    'Fever & pain':'Everyday relief essentials',
    'Cold & allergy':'Seasonal care and comfort',
    'Digestive health':'Gut and hydration essentials',
    'Wellness':'Vitamins and daily wellness',
    'Everyday care':'First aid and personal care',
    'Skin & hair':'Care for skin and hair',
    'Prescription':'Prescription-led medicines'
  };
  return <main className="premium-home">
    <section className="premium-hero">
      <div className="premium-hero-noise" />
      <div className="premium-hero-inner">
        <div className="premium-hero-copy">
          <div className="premium-eyebrow"><span className="premium-live-dot" /> A MORE THOUGHTFUL PHARMACY EXPERIENCE</div>
          <h1>Healthcare,<br/><em>with clarity.</em></h1>
          <p>Discover everyday essentials, understand what is inside each pack, and connect with pharmacy-led care — without the guesswork.</p>
          <form className="premium-search" onSubmit={e=>{e.preventDefault();navigate('/catalog');}}>
            <Search size={20}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Try fever, cold, cough, acidity or a medicine name…" aria-label="Search medicines, brands or ingredients"/><button type="submit">Explore <ArrowRight size={17}/></button>
          </form>
          <div className="premium-search-suggestions" aria-label="Popular searches">{quickSearches.map(term=><button key={term} type="button" onClick={()=>{setQuery(term);navigate('/catalog');}}>{term}</button>)}</div>
          <p className="premium-search-safety">Search helps you discover catalogue categories and products. It is not a diagnosis or a medicine recommendation.</p>
          <div className="premium-hero-meta"><span><ShieldCheck size={15}/> Transparent product details</span><span><PackageCheck size={15}/> Pharmacy-led fulfilment</span></div>
          <div className="premium-shortcuts"><Link to="/catalog">Browse catalogue <ArrowRight size={15}/></Link><Link to="/partner/apply">I'm a pharmacy <ArrowRight size={15}/></Link></div>
        </div>
        <div className="premium-hero-art" aria-label="Featured healthcare essentials">
          <div className="premium-art-orbit orbit-one"/><div className="premium-art-orbit orbit-two"/>
          <div className="premium-art-label"><span>MEDIGO / 01</span><strong>Care, considered.</strong></div>
          <div className="premium-art-main"><img src="https://www.bbassets.com/media/uploads/p/l/1200006505-4_1-crocin-advance-500mg-tablet.jpg" alt="Crocin Advance pack reference" loading="eager" decoding="async"/><span>EVERYDAY ESSENTIALS</span></div>
          <div className="premium-art-float float-vitamin"><img src="https://www.delmeds.com/cdn/shop/files/Evion_400_Vitamin_E_Capsule_New.jpg" alt="Evion 400 pack reference" loading="lazy" decoding="async"/><span>WELLNESS</span></div>
          <div className="premium-art-float float-ors"><img src="https://cureka-static.s3.ap-south-1.amazonaws.com/Uploads/2024/12/32.jpg" alt="ORS powder pack reference" loading="lazy" decoding="async"/><span>HYDRATION</span></div>
          <div className="premium-art-stamp"><ShieldCheck size={18}/><span><strong>Know what you choose</strong><small>Product details, made clearer</small></span></div>
        </div>
      </div>
      <div className="premium-hero-bottom"><span>DISCOVER</span><span>UNDERSTAND</span><span>CONNECT WITH CARE</span><span>01 — 03</span></div>
    </section>

    <section className="premium-trust-row">
      <div><span className="trust-icon"><ShieldCheck/></span><span><strong>Pharmacy-led</strong><small>Responsible fulfilment pathway</small></span></div>
      <div><span className="trust-icon"><ScanEyeIcon/></span><span><strong>Know the label</strong><small>Ingredient details where verified</small></span></div>
      <div><span className="trust-icon"><Heart/></span><span><strong>Care-first design</strong><small>Clear, accessible information</small></span></div>
      <div><span className="trust-icon"><Lock/></span><span><strong>Privacy-conscious</strong><small>Private account and prescription flows</small></span></div>
    </section>

    <section className="premium-categories">
      <div className="premium-section-heading"><div><span className="premium-kicker">FIND YOUR WAY</span><h2>Care starts with<br/><em>the right category.</em></h2></div><p>Explore the catalogue by need. Product suitability and prescription status should always be confirmed with a registered pharmacist.</p></div>
      <div className="premium-category-grid">{categories.slice(1).map((c,i)=><Link key={c} to={`/catalog?category=${encodeURIComponent(c)}`} className={`premium-category-card premium-category-${i+1}`}><span className="premium-category-number">0{i+1}</span><span className="premium-category-symbol">{i===0?<Activity/>:i===1?<Sparkles/>:i===2?<Heart/>:i===3?<ShieldCheck/>:<Pill/>}</span><strong>{c}</strong><small>{categoryCopy[c]||'Explore curated essentials'}</small><span className="premium-category-arrow"><ArrowRight size={17}/></span></Link>)}</div>
    </section>

    <section className="premium-featured">
      <div className="premium-section-heading"><div><span className="premium-kicker">THE MEDIGO EDIT</span><h2>Everyday essentials,<br/><em>made easier to explore.</em></h2></div><Link to="/catalog" className="premium-outline-link">View all products <ArrowRight size={16}/></Link></div>
      <div className="product-grid premium-product-grid">{featured.map(p=><ProductCard key={p.id} product={p} onAdd={onAdd} savedIds={savedIds} onToggleSaved={onToggleSaved}/>)}</div>
      <p className="premium-catalog-note"><ShieldCheck size={15}/> This is a demonstration catalogue. Images marked as illustrative are not actual medicine packs. Prices, stock and suitability are not confirmed until a licensed pharmacy reviews the product.</p>
    </section>

    <section className="premium-label-story">
      <div className="label-story-visual"><div className="label-story-card label-front"><span>FRONT OF PACK</span><div className="label-mock-pack"><b>MEDICINE</b><strong>Clear product<br/>information.</strong><small>Exact pack match required</small></div></div><div className="label-story-card label-back"><span>BACK OF PACK</span><div className="label-lines"><b>COMPOSITION</b><i/><i/><i/><b>MANUFACTURER</b><i/><i/><b>WARNINGS</b><i/><i/></div></div><div className="label-story-orbit"/></div>
      <div className="label-story-copy"><span className="premium-kicker">LOOK BEYOND THE FRONT</span><h2>Read the label.<br/><em>Know the details.</em></h2><p>Medicine information should be more than a product name. Our product pages are being built to show the front and back of the exact pack, active ingredients, manufacturer details and source references whenever verified data is available.</p><ul><li><ShieldCheck size={16}/> Front and back pack references</li><li><ShieldCheck size={16}/> Active ingredients and strengths</li><li><ShieldCheck size={16}/> Manufacturer and source details</li></ul><Link to="/catalog" className="premium-dark-link">Explore product details <ArrowRight size={16}/></Link></div>
    </section>

    <section className="premium-how">
      <div className="premium-section-heading"><div><span className="premium-kicker">A CLEARER JOURNEY</span><h2>Three steps.<br/><em>No guesswork.</em></h2></div><p>MediGo is being built around clarity at every step — from discovering a product to confirming it with a pharmacy.</p></div>
      <div className="premium-journey"><article><span>01 / DISCOVER</span><Search/><h3>Find what you need</h3><p>Search by symptom, medicine name, brand, ingredient or category.</p></article><article><span>02 / UNDERSTAND</span><ScanEyeIcon/><h3>Review product details</h3><p>Check pack references, composition and prescription notes when verified.</p></article><article><span>03 / CONNECT</span><Building2/><h3>Confirm with a pharmacy</h3><p>A licensed pharmacy must confirm stock, price and fulfilment before an order.</p></article></div>
    </section>

    <section className="premium-bottom-cta"><div><span className="premium-kicker">CARE, CLOSER TO HOME</span><h2>A better way to<br/><em>stay informed.</em></h2><p>Explore the catalogue and discover a more considered pharmacy experience.</p><Link to="/catalog" className="premium-light-link">Explore MediGo <ArrowRight size={17}/></Link></div><div className="cta-orb"><span>MG</span><i/><b/></div></section>
  </main>;
}

function ScanEyeIcon(){return <Activity/>;}


function Catalog({ onAdd, query, setQuery, savedIds, onToggleSaved, products }: { onAdd: (p: Product) => void; query: string; setQuery: (value: string) => void; savedIds: string[]; onToggleSaved: (id: string) => void; products: Product[] }) {
  const [searchParams] = useSearchParams();
  const [sort, setSort] = useState('featured');
  const [category, setCategory] = useState(searchParams.get('category') || 'All items');
  useEffect(() => { const requested = searchParams.get('category'); setCategory(categories.includes(requested || '') ? requested || 'All items' : 'All items'); }, [searchParams]);
  const [rxOnly, setRxOnly] = useState(false);
  const [withImageOnly, setWithImageOnly] = useState(false);
  const normalizedQuery = query.trim().toLowerCase();
  const intentLabel = getSearchIntentLabel(query);
  const filtered = useMemo(() => {
    const matching = products.filter(p => (category === 'All items' || p.category === category) && (!rxOnly || p.prescription) && (!withImageOnly || Boolean(p.frontImageUrl || p.imageUrl)) && matchesCatalogueSearch(p, normalizedQuery));
    return [...matching].sort((a,b) => sort === 'name' ? a.name.localeCompare(b.name) : sort === 'category' ? a.category.localeCompare(b.category) || a.name.localeCompare(b.name) : 0);
  }, [category, rxOnly, withImageOnly, normalizedQuery, products, sort]);
  return <main className="page-wrap"><div className="breadcrumb"><Link to="/">Home</Link><ChevronRight size={14}/><span>Medicine catalogue</span></div><div className="catalog-head"><div><span className="eyebrow">THE MEDIGO CATALOGUE</span><h1>Find your essentials.</h1><p>Search by symptom, medicine name, brand, ingredient or category. Pharmacy confirms the final product, price, stock and fulfilment details.</p></div><div className="catalog-count">{filtered.length}<span>of {products.length} catalogue items</span></div></div><div className="catalog-layout"><aside className="filter-panel"><h3>Categories</h3>{categories.map(c=><button key={c} className={category===c?'filter-active':''} onClick={()=>setCategory(c)}>{c}<ChevronRight size={15}/></button>)}<div className="filter-divider"/><h3>Refine results</h3><label className="check-filter"><input type="checkbox" checked={rxOnly} onChange={e=>setRxOnly(e.target.checked)}/> Prescription required</label><label className="check-filter"><input type="checkbox" checked={withImageOnly} onChange={e=>setWithImageOnly(e.target.checked)}/> Product photo reference</label><div className="filter-help"><ShieldCheck size={18}/><p>Prescription medicines are dispensed only after pharmacist verification.</p></div></aside><div className="catalog-results"><div className="results-toolbar"><span>Showing <strong>{filtered.length}</strong> of {products.length} listings</span><div className="catalog-toolbar-actions"><span className="demo-label"><span/> Demo catalogue · stock not live</span><label className="sort-control">Sort <select value={sort} onChange={e=>setSort(e.target.value)}><option value="featured">Recommended</option><option value="name">Name: A–Z</option><option value="category">Category</option></select></label></div></div>{intentLabel&&<div className="search-intent-note"><ShieldCheck size={16}/><span><strong>Related catalogue results for {intentLabel}</strong><small>These are discovery results only — symptoms can have different causes. They do not diagnose a condition or recommend a medicine. Ask a registered pharmacist or doctor for advice.</small></span></div>}{filtered.length ? <div className="product-grid">{filtered.map(p=><ProductCard key={p.id} product={p} onAdd={onAdd} savedIds={savedIds} onToggleSaved={onToggleSaved}/>)}</div> : <div className="empty-state"><Search size={28}/><h3>No matching items</h3><p>Try a different search or category.</p><button className="button-secondary" onClick={()=>{setCategory('All items');setRxOnly(false);setWithImageOnly(false);setQuery('');}}>Clear all filters</button></div>}</div></div></main>;
}

function ProductDetails({ onAdd, products, savedIds, onToggleSaved, session }: { onAdd: (p: Product, unit?: 'pack' | 'unit', quantity?: number) => void; products: Product[]; savedIds: string[]; onToggleSaved: (id: string) => void; session: any }) {
  const { id } = useParams();
  const [purchaseUnit,setPurchaseUnit] = useState<'pack'|'unit'>('pack');
  const [requestedQuantity,setRequestedQuantity] = useState(1);
  const [availabilityRequest,setAvailabilityRequest] = useState<any>(null);
  const [availabilityLoading,setAvailabilityLoading] = useState(false);
  const [availabilityBusy,setAvailabilityBusy] = useState(false);
  const [availabilityMessage,setAvailabilityMessage] = useState('');
  const [availabilityError,setAvailabilityError] = useState('');
  useEffect(()=>{setPurchaseUnit('pack');setRequestedQuantity(1);setAvailabilityRequest(null);setAvailabilityMessage('');setAvailabilityError('');},[id]);
  useEffect(()=>{
    let active=true;
    const load=async()=>{
      if(!session?.user?.id||!isSupabaseConfigured||!id){setAvailabilityLoading(false);return;}
      setAvailabilityLoading(true);
      const {data,error}=await supabase.from('availability_requests').select('id,status,created_at').eq('medicine_id',id).eq('status','open').maybeSingle();
      if(!active)return;
      setAvailabilityRequest(data??null);
      setAvailabilityError(error?'Availability request status could not be loaded.': '');
      setAvailabilityLoading(false);
    };
    void load();
    return()=>{active=false;};
  },[id,session?.user?.id]);
  const product = products.find(p=>p.id===id);
  if (!product) return <main className="page-wrap empty-state"><h2>Product not found</h2><Link to="/catalog">Back to catalogue</Link></main>;
  const related = products.filter(p=>p.category===product.category && p.id!==product.id).slice(0,4);
  return <main className="page-wrap">
    <div className="breadcrumb"><Link to="/">Home</Link><ChevronRight size={14}/><Link to="/catalog">Catalogue</Link><ChevronRight size={14}/><Link to={`/catalog?category=${encodeURIComponent(product.category)}`}>{product.category}</Link><ChevronRight size={14}/><span>{product.name}</span></div>
    <div className="detail-layout">
      <div className="detail-art"><div className="pack-gallery-grid"><section className="pack-view"><div className="pack-view-heading"><strong>Front of pack</strong><span>Product identity</span></div><ProductArt product={product}/>{product.frontImageVerified&&(product.frontImageSourceUrl||product.imageSourceUrl)&&<a className="image-source-link" href={product.frontImageSourceUrl||product.imageSourceUrl} target="_blank" rel="noreferrer">Image source ↗</a>}</section><section className="pack-view"><div className="pack-view-heading"><strong>Back of pack</strong><span>Composition & label</span></div>{product.backImageUrl&&product.backImageVerified?<img className="pack-back-image" src={product.backImageUrl} alt={`${product.name} back-of-pack label`} loading="lazy" decoding="async"/>:<div className="pack-image-pending"><ShieldCheck size={22}/><strong>Back label image not verified yet</strong><span>We will show the real manufacturer label here once a matching source is reviewed.</span></div>}{product.backImageSourceUrl&&<a className="image-source-link" href={product.backImageSourceUrl} target="_blank" rel="noreferrer">Back image source ↗</a>}</section></div><div className="detail-image-caption"><ShieldCheck size={14}/> Only manufacturer-matched pack images should be displayed.</div></div>
      <div className="detail-copy">
        <div className="detail-topline"><span className="eyebrow">{product.category.toUpperCase()}</span><span className={product.prescription?'detail-rx-pill':'detail-demo-pill'}>{product.prescription?'Prescription item':product.labelSourceUrl?'Source linked · pack verification pending':'Demo catalogue'}</span></div>
        <h1>{product.name}</h1><p className="detail-brand">{product.brand} · {product.strength}</p>
        <div className="detail-price">{product.indicativePriceMin!==undefined&&product.indicativePriceMax!==undefined?<><strong>₹{product.indicativePriceMin.toFixed(product.indicativePriceMin%1?1:0)}–₹{product.indicativePriceMax.toFixed(product.indicativePriceMax%1?1:0)}</strong><span>{product.pricePackLabel} · indicative online range</span>{product.indicativeMrp!==undefined&&<small>Reference MRP: ₹{product.indicativeMrp.toFixed(2)}</small>}{product.priceSourceNote&&<small>{product.priceSourceNote}</small>}</>:<>Price on request<small>No reliable pack-specific price reference yet.</small></>}<small>Not a live pharmacy quote. Local price, exact batch MRP, stock and final amount must be confirmed by the pharmacy.</small>{product.priceSourceUrl&&<a className="image-source-link" href={product.priceSourceUrl} target="_blank" rel="noreferrer">View price reference ↗</a>}</div>
        {product.prescription&&<div className="prescription-alert"><ShieldCheck/><span><strong>Prescription required</strong><small>A valid prescription must be reviewed by a registered pharmacist before dispensing.</small></span></div>}
        <p className="detail-description product-short-description">{getProductSummary(product)}</p><p className="detail-description">{product.description}</p>
        <section className="composition-panel"><div className="composition-heading"><span className="eyebrow">LABEL INFORMATION</span><h2>Ingredients & composition</h2></div>{product.composition?<p className="composition-copy">{product.composition}</p>:<p className="composition-pending">Composition has not yet been verified against the exact manufacturer pack. Please check the physical label or ask a registered pharmacist.</p>}{product.excipients&&<div className="composition-extra"><strong>Excipients / other ingredients</strong><p>{product.excipients}</p></div>}{product.manufacturer&&<div className="composition-extra"><strong>Manufacturer</strong><p>{product.manufacturer}</p></div>}{product.labelSourceUrl&&<a className="image-source-link" href={product.labelSourceUrl} target="_blank" rel="noreferrer">View label / manufacturer source ↗</a>}</section>
        {product.unitRequestAllowed&&<section className="unit-request-panel"><div><span className="eyebrow">FLEXIBLE QUANTITY</span><h3>Need less than a full pack?</h3><p>For selected products only. Small quantities are requests, not guaranteed loose sales. The pharmacy must confirm the exact pack, strip integrity and applicable dispensing rules.</p></div><div className="unit-choice-row"><button type="button" className={purchaseUnit==='pack'?'unit-choice active':'unit-choice'} onClick={()=>setPurchaseUnit('pack')}>Full pack</button><button type="button" className={purchaseUnit==='unit'?'unit-choice active':'unit-choice'} onClick={()=>setPurchaseUnit('unit')}>Request by {product.unitLabel}</button></div>{purchaseUnit==='unit'&&<><label className="unit-quantity-label">Requested quantity<select value={requestedQuantity} onChange={e=>setRequestedQuantity(Number(e.target.value))}>{Array.from({length:product.unitRequestMax||3},(_,i)=>i+1).map(n=><option key={n} value={n}>{n} {product.unitLabel}{n>1?'s':''}</option>)}</select></label>{product.unitPriceMin!==undefined&&product.unitPriceMax!==undefined&&<small className="unit-price-hint">Indicative reference: ₹{(product.unitPriceMin*requestedQuantity).toFixed(2)}–₹{(product.unitPriceMax*requestedQuantity).toFixed(2)} total · final quote by pharmacy</small>}<small className="unit-request-note">{product.unitRequestNote}</small></>}</section>}<div className="detail-actions"><button className="button-primary" onClick={()=>onAdd(product,purchaseUnit,purchaseUnit==='unit'?requestedQuantity:1)}>{purchaseUnit==='unit'?'Add quantity request':'Add full pack'} <Plus size={18}/></button><Link to={'/catalog?category='+encodeURIComponent(product.category)} className="detail-back-link">Explore {product.category}</Link></div>
        <section className="availability-watch-panel">
          <div className="availability-watch-copy"><span className="eyebrow">AVAILABILITY WATCH</span><h3>Not available at your pharmacy?</h3><p>Save an interest request for this exact listing. It helps MediGo understand demand; live stock alerts are not active yet.</p></div>
          {!session?.user?.id
            ? <Link className="button-secondary" to="/login">Sign in to save request</Link>
            : !isSupabaseConfigured
              ? <small>Availability requests are unavailable in preview mode.</small>
              : availabilityLoading
                ? <small>Checking your request…</small>
                : availabilityRequest
                  ? <div className="availability-request-state"><strong><ShieldCheck size={15}/> Request saved</strong><small>Saved on {new Date(availabilityRequest.created_at).toLocaleDateString('en-IN')}. This is not a stock confirmation or notification subscription.</small><button type="button" className="button-secondary" disabled={availabilityBusy} onClick={async()=>{setAvailabilityBusy(true);setAvailabilityError('');const {error}=await supabase.from('availability_requests').delete().eq('id',availabilityRequest.id);if(error)setAvailabilityError('Could not cancel the request. Please try again.');else{setAvailabilityRequest(null);setAvailabilityMessage('Your availability request was cancelled.');}setAvailabilityBusy(false);}}>{availabilityBusy?'Cancelling…':'Cancel request'}</button></div>
                  : <button type="button" className="button-secondary" disabled={availabilityBusy} onClick={async()=>{setAvailabilityBusy(true);setAvailabilityError('');setAvailabilityMessage('');const {data,error}=await supabase.from('availability_requests').insert({customer_id:session.user.id,medicine_id:id,status:'open'}).select('id,status,created_at').single();if(error){if(error.code==='23505'){const existing=await supabase.from('availability_requests').select('id,status,created_at').eq('medicine_id',id).eq('status','open').maybeSingle();if(existing.data)setAvailabilityRequest(existing.data);else setAvailabilityError('Could not save your request. Please try again.');}else setAvailabilityError('Could not save your request. Please try again.');}else{setAvailabilityRequest(data);setAvailabilityMessage('Your interest request has been saved.');}setAvailabilityBusy(false);}}>{availabilityBusy?'Saving…':'Request availability update'}</button>}
          {availabilityMessage&&<small className="availability-feedback">{availabilityMessage}</small>}
          {availabilityError&&<small className="availability-feedback error">{availabilityError}</small>}
        </section>
        <div className="detail-assurance"><ShieldCheck size={17}/> No medicine is dispensed without pharmacy confirmation.</div>
        <div className="detail-facts"><div><span>Brand / listed maker</span><strong>{product.brand}</strong></div><div><span>Listed format</span><strong>{product.strength}</strong></div><div><span>Availability</span><strong>Not verified</strong></div><div><span>Price</span><strong>Pharmacy confirmation</strong></div></div>
        {product.imageSourceUrl&&<a className="image-source-link" href={product.imageSourceUrl} target="_blank" rel="noreferrer">View product image reference ↗</a>}
      </div>
    </div>
    {related.length>0&&<section className="related-section"><div className="section-heading"><div><span className="eyebrow">KEEP EXPLORING</span><h2>More in {product.category.toLowerCase()}.</h2><p>Other listings in this demo category.</p></div><Link to={`/catalog?category=${encodeURIComponent(product.category)}`} className="text-link">View category <ArrowRight size={16}/></Link></div><div className="product-grid">{related.map(p=><ProductCard key={p.id} product={p} onAdd={onAdd} savedIds={savedIds} onToggleSaved={onToggleSaved}/>)}</div></section>}
  </main>;
}
function SavedPage({ savedIds, onAdd, onToggleSaved, products }: { savedIds: string[]; onAdd: (p: Product) => void; onToggleSaved: (id: string) => void; products: Product[] }) {
  const saved = products.filter(product => savedIds.includes(product.id));
  return <main className="page-wrap"><div className="breadcrumb"><Link to="/">Home</Link><ChevronRight size={14}/><span>Saved items</span></div><div className="catalog-head"><div><span className="eyebrow">YOUR SHORTLIST</span><h1>Saved for later.</h1><p>Keep the products you want to review in one place.</p></div><div className="catalog-count">{saved.length}<span>saved items</span></div></div>{saved.length ? <div className="product-grid">{saved.map(product => <ProductCard key={product.id} product={product} onAdd={onAdd} savedIds={savedIds} onToggleSaved={onToggleSaved}/>)}</div> : <div className="empty-state"><Bookmark size={30}/><h2>No saved items yet.</h2><p>Tap the bookmark on any product to save it here.</p><Link to="/catalog" className="button-primary">Explore catalogue <ArrowRight size={17}/></Link></div>}</main>;
}

function CartPage({ cart, setCart }: { cart: CartLine[]; setCart: (items: CartLine[])=>void }) {
  const navigate = useNavigate();
  const total = cart.reduce((n,item)=>n+item.quantity,0);
  return <main className="page-wrap"><div className="breadcrumb"><Link to="/">Home</Link><ChevronRight size={14}/><span>Your cart</span></div><div className="cart-head"><div><span className="eyebrow">YOUR SELECTION</span><h1>Your care basket.</h1><p>{total} {total===1?'item':'items'} saved for review</p></div></div>{cart.length===0?<div className="empty-state"><ShoppingBag size={34}/><h2>Your basket is waiting.</h2><p>Explore the catalogue and add the items you need.</p><Link to="/catalog" className="button-primary">Browse catalogue <ArrowRight size={17}/></Link></div>:<div className="cart-layout"><div className="cart-items">{cart.map(item=><article className="cart-item" key={item.id + '-' + item.purchaseUnit}><ProductArt product={item}/><div className="cart-item-copy"><span>{item.brand}</span><strong>{item.name}</strong><small>{item.strength}</small><small className="cart-unit-kind">{item.purchaseUnit==='unit'?'Requested: individual '+(item.unitLabel||'unit'):'Full pack'+(item.pricePackLabel?' · '+item.pricePackLabel:'')}</small>{item.prescription&&<em>Prescription required</em>}</div><div className="quantity-control"><button onClick={()=>setCart(cart.map(x=>x.id===item.id&&x.purchaseUnit===item.purchaseUnit?{...x,quantity:Math.max(1,x.quantity-1)}:x))}><Minus size={14}/></button><b>{item.quantity}</b><button disabled={item.quantity>=50} title={item.quantity>=50?'Maximum 50 units per item':'Increase quantity'} onClick={()=>setCart(cart.map(x=>x.id===item.id&&x.purchaseUnit===item.purchaseUnit?{...x,quantity:Math.min(50,x.quantity+1)}:x))}><Plus size={14}/></button></div><button className="remove-button" onClick={()=>setCart(cart.filter(x=>x.id!==item.id))} aria-label="Remove item"><Trash2 size={17}/></button></article>)}</div><aside className="cart-summary"><h3>Order summary</h3><div className="summary-row"><span>Items</span><strong>{total}</strong></div><div className="summary-row"><span>Product prices</span><strong>To be confirmed</strong></div><div className="summary-row"><span>Delivery</span><strong>To be confirmed</strong></div><div className="summary-total"><span>Estimated total</span><strong>Confirmed by pharmacy</strong></div><p>We do not display unverified medicine prices or delivery charges.</p><button className="button-primary full-width" onClick={()=>navigate('/checkout')}>Continue <ArrowRight size={17}/></button><Link to="/catalog" className="continue-link">Continue shopping</Link></aside></div>}</main>;
}

function Checkout({ cart }: { cart: CartLine[] }) {
  const totalUnits = cart.reduce((sum,item)=>sum+item.quantity,0);
  return <main className="page-wrap"><div className="breadcrumb"><Link to="/">Home</Link><ChevronRight size={14}/><Link to="/cart">Cart</Link><ChevronRight size={14}/><span>Checkout</span></div><div className="checkout-panel"><div className="checkout-icon"><ShieldCheck size={30}/></div><span className="eyebrow">ORDER REVIEW · PRE-LAUNCH</span><h1>{cart.length ? 'Your selection, clearly laid out.' : 'Your basket is empty.'}</h1>{cart.length ? <><p>Review the items you selected. This is a preparation screen only; it does not collect payment, submit an order or reserve pharmacy stock.</p><div className="setup-callout"><strong>Basket summary · {totalUnits} {totalUnits===1?'unit':'units'}</strong><ul>{cart.map(item=><li key={item.id}>{item.name} × {item.quantity} {item.purchaseUnit==='unit'?(item.unitLabel||'unit'):'pack'}{item.prescription?' — valid prescription required':''}</li>)}</ul><p>Medicine prices, stock, delivery charges and final substitutions must be confirmed by a participating pharmacy before an order can be placed.</p></div>{cart.some(item=>item.prescription)&&<div className="setup-callout"><strong>Prescription items in your basket</strong><p>A valid prescription will be required for {cart.filter(item=>item.prescription).map(item=>item.name).join(', ')}. Secure document upload and pharmacist review must be completed before dispensing. Do not send prescriptions through ordinary email or chat.</p></div>}</> : <p>Add items from the catalogue before reviewing a basket.</p>}<div className="setup-callout"><strong>Why ordering is not enabled yet</strong><ul><li>Real pharmacy partners with independently verified licences</li><li>Live stock and pharmacy-confirmed prices</li><li>Secure prescription upload and pharmacist review</li><li>Payment and delivery partner integrations</li><li>End-to-end testing, privacy and regulatory review</li></ul></div><div className="checkout-actions">{cart.length>0&&<Link to="/cart" className="continue-link">Return to basket</Link>}<Link to="/catalog" className="button-primary">{cart.length?'Continue browsing':'Explore catalogue'} <ArrowRight size={17}/></Link></div></div></main>;
}

function AuthPage({ mode }: { mode: 'login'|'register' }) {
  const [email,setEmail]=useState(''); const [password,setPassword]=useState(''); const [busy,setBusy]=useState(false); const [message,setMessage]=useState('');
  const navigate=useNavigate();
  const submit=async(e:FormEvent)=>{e.preventDefault();if(!isSupabaseConfigured){setMessage('Account access is not connected yet. Supabase environment variables and the database setup are required.');return;}setBusy(true);setMessage('');try{const result=mode==='login'?await supabase.auth.signInWithPassword({email,password}):await supabase.auth.signUp({email,password,options:{data:{role:'customer'}}});if(result.error)throw result.error;setMessage(mode==='login'?'Signed in successfully.':'Check your email to confirm your account.');if(mode==='login')navigate('/account');}catch(err){setMessage(err instanceof Error?err.message:'Authentication failed.');}finally{setBusy(false);}};
  return <main className="auth-wrap"><div className="auth-aside"><Brand/><span className="eyebrow">WELCOME TO MEDIGO</span><h1>Care that feels<br/><em>closer.</em></h1><p>Everyday healthcare essentials, thoughtfully brought together.</p><div className="auth-aside-note"><ShieldCheck/> Your information stays protected by secure account access.</div></div><form className="auth-card" onSubmit={submit}><span className="eyebrow">{mode==='login'?'WELCOME BACK':'GET STARTED'}</span><h2>{mode==='login'?'Sign in to MediGo':'Create your account'}</h2><p>{mode==='login'?'Access your saved details and order updates.':'Create a customer account to get started.'}</p><label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<input type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/></label><button className="button-primary full-width" disabled={busy}>{busy?'Please wait…':mode==='login'?'Sign in':'Create account'} <ArrowRight size={17}/></button>{message&&<div className="form-message">{message}</div>}<div className="auth-switch">{mode==='login'?'New to MediGo?':'Already have an account?'} <Link to={mode==='login'?'/register':'/login'}>{mode==='login'?'Create account':'Sign in'}</Link></div><small className="auth-footnote">Pharmacy and administrator access is provisioned separately; it cannot be self-selected during registration.</small></form></main>;
}

function PharmacyApplicationForm({session}:{session:any}) {
  const [businessName,setBusinessName]=useState('');
  const [licenseNumber,setLicenseNumber]=useState('');
  const [address,setAddress]=useState('');
  const [city,setCity]=useState('');
  const [state,setState]=useState('');
  const [pincode,setPincode]=useState('');
  const [phone,setPhone]=useState('');
  const [file,setFile]=useState<File|null>(null);
  const [application,setApplication]=useState<any>(null);
  const [role,setRole]=useState<string|null>(null);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  useEffect(()=>{
    if(!session||!isSupabaseConfigured){setLoading(false);return;}
    let active=true;
    const load=async()=>{
      const [profileResult,applicationResult]=await Promise.all([
        supabase.from('profiles').select('role').eq('id',session.user.id).maybeSingle(),
        supabase.from('pharmacy_applications').select('id,status,review_reason,created_at').eq('applicant_id',session.user.id).order('created_at',{ascending:false}).limit(1).maybeSingle()
      ]);
      if(!active)return;
      setRole(profileResult.data?.role??null);
      setApplication(applicationResult.data??null);
      if(applicationResult.error)setError('Your application status could not be loaded.');
      setLoading(false);
    };
    void load();
    return()=>{active=false;};
  },[session]);
  const submit=async(event:FormEvent)=>{
    event.preventDefault();
    if(!session){setError('Sign in before submitting a pharmacy application.');return;}
    if(!file){setError('Upload a pharmacy licence document to continue.');return;}
    if(!['application/pdf','image/jpeg','image/png','image/webp'].includes(file.type)){setError('Upload a PDF, JPG, PNG or WebP licence document.');return;}
    if(file.size>10*1024*1024){setError('The licence document must be 10 MB or smaller.');return;}
    setBusy(true);setError('');setMessage('');
    const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
    const filePath=`${session.user.id}/${crypto.randomUUID()}-${safeName}`;
    const upload=await supabase.storage.from('pharmacy-licenses').upload(filePath,file,{upsert:false,contentType:file.type});
    if(upload.error){setError(upload.error.message);setBusy(false);return;}
    const result=await supabase.from('pharmacy_applications').insert({
      applicant_id:session.user.id,business_name:businessName.trim(),license_number:licenseNumber.trim(),
      address:address.trim(),city:city.trim(),state:state.trim(),pincode:pincode.trim()||null,
      contact_phone:phone.trim(),license_file_path:filePath,status:'pending'
    }).select('id,status,review_reason,created_at').single();
    if(result.error){
      await supabase.storage.from('pharmacy-licenses').remove([filePath]);
      setError(result.error.message);
    }else{
      setApplication(result.data);
      setMessage('Your application has been submitted for independent licence review.');
    }
    setBusy(false);
  };
  if(!session)return <main className="page-wrap"><div className="empty-state"><Building2 size={34}/><h2>Partner with MediGo</h2><p>Create or sign in to a customer account first. Pharmacy privileges are granted only after licence review.</p><Link to="/login" className="button-primary">Sign in to continue</Link></div></main>;
  if(loading)return <main className="page-wrap"><div className="empty-state">Checking partner application status…</div></main>;
  if(role==='pharmacy')return <main className="page-wrap"><div className="workspace-pending"><ShieldCheck size={30}/><h2>Your pharmacy profile is active.</h2><p>Use the pharmacy workspace to manage verified inventory and incoming orders.</p><Link to="/pharmacy" className="button-primary">Open pharmacy workspace</Link></div></main>;
  if(role==='admin')return <main className="page-wrap"><div className="workspace-pending"><ShieldCheck size={30}/><h2>Administrator account</h2><p>Pharmacy applications are managed in the admin workspace.</p><Link to="/admin" className="button-primary">Open admin workspace</Link></div></main>;
  return <main className="page-wrap partner-application-page"><div className="breadcrumb"><Link to="/">Home</Link><ChevronRight size={14}/><span>Pharmacy partners</span></div><div className="partner-application-intro"><span className="eyebrow">PHARMACY PARTNERS</span><h1>Bring your pharmacy closer to customers.</h1><p>Submit your pharmacy details and licence document. Our team must independently review the licence before any pharmacy account can accept orders.</p></div>
    {application?.status==='pending'?<section className="workspace-pending application-status-card"><span className="verification-state pending">Under review</span><h2>Application received.</h2><p>We have your application. Pharmacy access, public listing and order handling remain disabled until verification is completed.</p><small>Submitted {new Date(application.created_at).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</small></section>:application?.status==='approved'?<section className="workspace-pending application-status-card"><span className="verification-state verified">Approved</span><h2>Pharmacy profile verified.</h2><Link to="/pharmacy" className="button-primary">Open pharmacy workspace</Link></section>:application?.status==='rejected'?<div className="workspace-alert">Previous application was not approved: {application.review_reason||'Please contact MediGo support before reapplying.'}</div>:null}
    {!application||application.status==='rejected'?<form className="partner-application-form" onSubmit={submit}><div className="form-section-title"><Building2/><div><strong>Pharmacy details</strong><small>Enter details exactly as shown on your current licence.</small></div></div><div className="partner-form-grid"><label>Registered pharmacy name<input required maxLength={160} value={businessName} onChange={e=>setBusinessName(e.target.value)} placeholder="Business / pharmacy name"/></label><label>Drug licence number<input required maxLength={120} value={licenseNumber} onChange={e=>setLicenseNumber(e.target.value)} placeholder="Licence number"/></label><label className="partner-form-wide">Full business address<textarea required maxLength={300} rows={3} value={address} onChange={e=>setAddress(e.target.value)} placeholder="Shop number, street and locality"/></label><label>City<input required maxLength={100} value={city} onChange={e=>setCity(e.target.value)} placeholder="City"/></label><label>State<input required maxLength={100} value={state} onChange={e=>setState(e.target.value)} placeholder="State"/></label><label>PIN code<input inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={pincode} onChange={e=>setPincode(e.target.value)} placeholder="6-digit PIN code"/></label><label>Contact phone<input required type="tel" minLength={8} maxLength={20} value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Pharmacy contact number"/></label></div><label className="license-upload"><span><FileText size={20}/><strong>Drug licence document</strong><small>PDF, JPG, PNG or WebP · up to 10 MB · private upload</small></span><input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" onChange={e=>setFile(e.target.files?.[0]??null)}/>{file&&<small className="selected-file">{file.name}</small>}</label>{error&&<p className="form-error" role="alert">{error}</p>}{message&&<p className="form-success" role="status">{message}</p>}<button className="button-primary" type="submit" disabled={busy}>{busy?'Submitting securely…':'Submit for licence review'} <ArrowRight size={17}/></button><p className="partner-privacy-note"><Lock size={14}/> Licence documents are stored in private storage and visible only to the applicant and authorized administrators.</p></form>:null}
  </main>;
}

function MedicineCatalogManager({items,onChange}:{items:any[];onChange:(items:any[])=>void}) {
  const [name,setName]=useState('');
  const [brand,setBrand]=useState('');
  const [genericName,setGenericName]=useState('');
  const [strength,setStrength]=useState('');
  const [dosageForm,setDosageForm]=useState('');
  const [packSize,setPackSize]=useState('');
  const [category,setCategory]=useState('Everyday care');
  const [description,setDescription]=useState('');
  const [requiresPrescription,setRequiresPrescription]=useState(false);
  const [imageUrl,setImageUrl]=useState('');
  const [imageSourceUrl,setImageSourceUrl]=useState('');
  const [backImageUrl,setBackImageUrl]=useState('');
  const [backImageSourceUrl,setBackImageSourceUrl]=useState('');
  const [composition,setComposition]=useState('');
  const [excipients,setExcipients]=useState('');
  const [manufacturer,setManufacturer]=useState('');
  const [labelSourceUrl,setLabelSourceUrl]=useState('');
  const [productSourceUrl,setProductSourceUrl]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const save=async(event:FormEvent)=>{
    event.preventDefault();
    const validUrl=(value:string)=>/^https?:\/\/\S+$/i.test(value.trim());
    if(!validUrl(productSourceUrl)|| (imageUrl.trim()&&!validUrl(imageSourceUrl)) || (backImageUrl.trim()&&!validUrl(backImageSourceUrl)) || ((composition.trim()||imageUrl.trim()||backImageUrl.trim())&&!validUrl(labelSourceUrl))){setError('Add valid product and label source URLs. Every pack image needs its own source reference.');return;}
    setBusy(true);setError('');setMessage('');
    let frontUrl=imageUrl.trim();
    let backUrl=backImageUrl.trim();
    const {data,error}=await supabase.from('medicines').insert({
      name:name.trim(),brand:brand.trim()||null,generic_name:genericName.trim()||null,
      strength:strength.trim()||null,dosage_form:dosageForm.trim()||null,pack_size:packSize.trim()||null,
      category,description:description.trim(),requires_prescription:requiresPrescription,
      image_url:frontUrl||null,image_source_url:imageSourceUrl.trim()||null,
      front_image_url:frontUrl||null,back_image_url:backUrl||null,front_image_verified:false,back_image_verified:false,
      front_image_source_url:imageSourceUrl.trim()||null,back_image_source_url:backImageSourceUrl.trim()||null,
      composition:composition.trim()||null,excipients:excipients.trim()||null,manufacturer:manufacturer.trim()||null,label_source_url:labelSourceUrl.trim()||null,
      product_source_url:productSourceUrl.trim(),price:null,mrp:null,price_source_url:null,
      price_verified_at:null,is_active:true
    }).select('id,name,brand,strength,category,requires_prescription,image_url,image_source_url,product_source_url,front_image_url,back_image_url,front_image_verified,back_image_verified,front_image_source_url,back_image_source_url,composition,excipients,manufacturer,label_source_url,is_active').single();
    if(error)setError(error.message);
    else{onChange([...items,data].sort((a,b)=>a.name.localeCompare(b.name)));setName('');setBrand('');setGenericName('');setStrength('');setDosageForm('');setPackSize('');setDescription('');setRequiresPrescription(false);setImageUrl('');setImageSourceUrl('');setBackImageUrl('');setBackImageSourceUrl('');setComposition('');setExcipients('');setManufacturer('');setLabelSourceUrl('');setProductSourceUrl('');setMessage('Medicine added to the active catalogue. Pharmacy-specific pricing remains unset.');}
    setBusy(false);
  };
  const toggleActive=async(item:any)=>{
    setBusy(true);setError('');const {data,error}=await supabase.from('medicines').update({is_active:!item.is_active}).eq('id',item.id).select('id,is_active').single();
    if(error)setError(error.message);else onChange(items.map(row=>row.id===item.id?{...row,is_active:data.is_active}:row));
    setBusy(false);
  };
  return <section className="workspace-pending orders-panel medicine-manager"><div className="orders-panel-head"><div><span className="eyebrow">CATALOGUE GOVERNANCE</span><h2>Medicine catalogue</h2></div><span className="live-pill"><i/> Admin only</span></div><form className="medicine-admin-form" onSubmit={save}><label>Product name<input required maxLength={160} value={name} onChange={e=>setName(e.target.value)} placeholder="Medicine / product name"/></label><label>Brand<input value={brand} onChange={e=>setBrand(e.target.value)} placeholder="Brand"/></label><label>Generic name<input value={genericName} onChange={e=>setGenericName(e.target.value)} placeholder="Generic name"/></label><label>Strength<input value={strength} onChange={e=>setStrength(e.target.value)} placeholder="e.g. 500 mg"/></label><label>Dosage form<input value={dosageForm} onChange={e=>setDosageForm(e.target.value)} placeholder="Tablet, capsule…"/></label><label>Pack size<input value={packSize} onChange={e=>setPackSize(e.target.value)} placeholder="e.g. 10 tablets"/></label><label>Category<select value={category} onChange={e=>setCategory(e.target.value)}>{categories.filter(item=>item!=='All items').map(item=><option key={item}>{item}</option>)}</select></label><label className="medicine-admin-wide">Product description<textarea required rows={2} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Verified product facts only; no treatment claims."/></label><label className="medicine-admin-wide">Product source URL<input required type="url" value={productSourceUrl} onChange={e=>setProductSourceUrl(e.target.value)} placeholder="https://manufacturer-or-authorized-listing.in"/></label><label>Front pack image URL<input type="url" value={imageUrl} onChange={e=>setImageUrl(e.target.value)} placeholder="Manufacturer / authorised image URL"/></label><label>Front image source URL<input type="url" value={imageSourceUrl} onChange={e=>setImageSourceUrl(e.target.value)} placeholder="Page proving this exact pack image"/></label><label>Back label image URL<input type="url" value={backImageUrl} onChange={e=>setBackImageUrl(e.target.value)} placeholder="Readable back-of-pack image URL"/></label><label>Back image source URL<input type="url" value={backImageSourceUrl} onChange={e=>setBackImageSourceUrl(e.target.value)} placeholder="Source for this exact back label"/></label><label className="medicine-admin-wide">Active ingredients / composition<textarea rows={3} value={composition} onChange={e=>setComposition(e.target.value)} placeholder="Exact active ingredients and quantity per tablet / 5 ml / dose, as printed on pack"/></label><label className="medicine-admin-wide">Excipients / other ingredients<textarea rows={2} value={excipients} onChange={e=>setExcipients(e.target.value)} placeholder="Only if stated on the verified label"/></label><label>Manufacturer<input value={manufacturer} onChange={e=>setManufacturer(e.target.value)} placeholder="Exact manufacturer name"/></label><label>Label / manufacturer source URL<input type="url" value={labelSourceUrl} onChange={e=>setLabelSourceUrl(e.target.value)} placeholder="Official label or manufacturer page"/></label><label className="medicine-rx-check"><input type="checkbox" checked={requiresPrescription} onChange={e=>setRequiresPrescription(e.target.checked)}/> Prescription required</label><button className="button-primary" disabled={busy} type="submit">{busy?'Saving…':'Add verified catalogue record'}</button></form>{error&&<p className="form-error" role="alert">{error}</p>}{message&&<p className="form-success" role="status">{message}</p>}<div className="medicine-admin-list">{items.length===0?<p>No medicine records yet. Add verified product facts before pharmacy inventory can be listed.</p>:items.map(item=><article className="medicine-admin-row" key={item.id}><div><strong>{item.name}</strong><small>{item.brand||'Unbranded'} · {item.strength||'Strength not listed'} · {item.category}</small></div><span className={item.is_active?'verification-state verified':'verification-state pending'}>{item.is_active?'Active':'Inactive'}</span><button className="button-secondary" disabled={busy} onClick={()=>void toggleActive(item)}>{item.is_active?'Deactivate':'Activate'}</button></article>)}</div><p className="admin-review-note">Catalogue records contain product facts only. Do not add unverified prices, medical claims or images without usage rights. Pharmacy-specific prices are entered by each verified pharmacy.</p></section>;
}

function Workspace({ kind, session }: { kind: 'pharmacy'|'admin'; session: any }) {
  const [role,setRole]=useState<string|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [workspaceLoading,setWorkspaceLoading]=useState(false);
  const [workspaceError,setWorkspaceError]=useState('');
  const [orders,setOrders]=useState<any[]>([]);
  const [orderItems,setOrderItems]=useState<Record<string,any[]>>({});
  const [inventory,setInventory]=useState<any[]>([]);
  const [medicineOptions,setMedicineOptions]=useState<any[]>([]);
  const [inventoryMedicineId,setInventoryMedicineId]=useState('');
  const [inventoryStock,setInventoryStock]=useState('0');
  const [inventoryPrice,setInventoryPrice]=useState('');
  const [inventoryMrp,setInventoryMrp]=useState('');
  const [inventorySource,setInventorySource]=useState('');
  const [inventoryBusy,setInventoryBusy]=useState(false);
  const [inventoryMessage,setInventoryMessage]=useState('');
  const [prescriptions,setPrescriptions]=useState<any[]>([]);
  const [rejectionReasons,setRejectionReasons]=useState<Record<string,string>>({});
  const [pharmacy,setPharmacy]=useState<any>(null);
  const [pharmacies,setPharmacies]=useState<any[]>([]);
  const [medicineRecords,setMedicineRecords]=useState<any[]>([]);
  const [applications,setApplications]=useState<any[]>([]);
  const [applicationReasons,setApplicationReasons]=useState<Record<string,string>>({});
  const [adminStats,setAdminStats]=useState({orders:0,pharmacies:0,medicines:0});
  const [actionBusy,setActionBusy]=useState<string|null>(null);

  useEffect(()=>{
    let active=true;
    const check=async()=>{
      if(!session){setLoading(false);return;}
      if(!isSupabaseConfigured){setLoading(false);return;}
      const {data,error}=await supabase.from('profiles').select('role').eq('id',session.user.id).maybeSingle();
      if(!active)return;
      if(error)setError('The MediGo profile schema is not available yet.');
      else setRole(data?.role??null);
      setLoading(false);
    };
    void check();
    return()=>{active=false;};
  },[session]);

  useEffect(()=>{
    if(!session||!isSupabaseConfigured||!role||(role!==kind&&role!=='admin'))return;
    let active=true;
    const load=async()=>{
      setWorkspaceLoading(true);
      setWorkspaceError('');
      if(kind==='pharmacy'){
        const [profileResult,ordersResult,inventoryResult,medicineResult]=await Promise.all([
          supabase.from('pharmacies').select('name,city,is_verified,is_open').eq('id',session.user.id).maybeSingle(),
          supabase.from('orders').select('id,status,total_amount,created_at').eq('pharmacy_id',session.user.id).order('created_at',{ascending:false}).limit(30),
          supabase.from('pharmacy_inventory').select('medicine_id,stock_quantity,is_available,price,mrp,price_verified_at,price_source_url,medicine:medicines(name,brand,strength)').eq('pharmacy_id',session.user.id).order('updated_at',{ascending:false}),
          supabase.from('medicines').select('id,name,brand,strength,requires_prescription').eq('is_active',true).order('name')
        ]);
        if(!active)return;
        if(profileResult.error||ordersResult.error||inventoryResult.error||medicineResult.error)setWorkspaceError('Pharmacy operations data could not be loaded.');
        let prescriptionRows:any[]=[];
        if(ordersResult.data?.length){const {data,error}=await supabase.from('prescriptions').select('id,order_id,file_path,status,created_at').in('order_id',ordersResult.data.map(order=>order.id));if(error)setWorkspaceError('Prescription review data could not be loaded.');else prescriptionRows=data??[];}
        if(!active)return;
        setPharmacy(profileResult.data??null);
        setOrders(ordersResult.data??[]);
        if(ordersResult.data?.length){
          const {data:itemRows,error:itemError}=await supabase.from('order_items').select('id,order_id,quantity,unit_price,medicine:medicines(name,brand,strength)').in('order_id',ordersResult.data.map(order=>order.id));
          if(!active)return;
          if(itemError)setWorkspaceError('Order list loaded, but medicine line items could not be loaded.');
          else{
            const grouped:Record<string,any[]>={};
            (itemRows??[]).forEach((item:any)=>{(grouped[item.order_id]??=[]).push(item);});
            setOrderItems(grouped);
          }
        }else{setOrderItems({});}
        setInventory(inventoryResult.data??[]);
        setMedicineOptions(medicineResult.data??[]);
        setPrescriptions(prescriptionRows);
      }else{
        const [ordersResult,pharmaciesResult,medicinesResult,applicationsResult]=await Promise.all([
          supabase.from('orders').select('id',{count:'exact',head:true}),
          supabase.from('pharmacies').select('id,name,city,is_verified,is_open,created_at',{count:'exact'}).order('created_at',{ascending:false}).limit(12),
          supabase.from('medicines').select('id,name,brand,strength,category,requires_prescription,image_url,image_source_url,product_source_url,front_image_url,back_image_url,front_image_verified,back_image_verified,front_image_source_url,back_image_source_url,composition,excipients,manufacturer,label_source_url,is_active',{count:'exact'}).order('name').limit(100),
          supabase.from('pharmacy_applications').select('id,applicant_id,business_name,license_number,address,city,state,pincode,contact_phone,license_file_path,status,review_reason,created_at').order('created_at',{ascending:false}).limit(30)
        ]);
        if(!active)return;
        if(ordersResult.error||pharmaciesResult.error||medicinesResult.error||applicationsResult.error)setWorkspaceError('Admin reporting data could not be loaded.');
        setAdminStats({orders:ordersResult.count??0,pharmacies:pharmaciesResult.count??0,medicines:medicinesResult.count??0});
        setPharmacies(pharmaciesResult.data??[]);
        setMedicineRecords(medicinesResult.data??[]);
        setApplications(applicationsResult.data??[]);
      }
      setWorkspaceLoading(false);
    };
    void load();
    let channel=supabase.channel(`workspace-orders-${kind}-${session.user.id}`);
    if(kind==='pharmacy'){
      channel=channel.on('postgres_changes',{event:'*',schema:'public',table:'orders',filter:`pharmacy_id=eq.${session.user.id}`},()=>{void load();});
    }else{
      channel=channel.on('postgres_changes',{event:'*',schema:'public',table:'orders'},()=>{void load();});
    }
    channel.subscribe();
    return()=>{active=false;void supabase.removeChannel(channel);};
  },[session,role,kind]);

  const updateStatus=async(orderId:string,nextStatus:string)=>{
    setActionBusy(orderId);
    setWorkspaceError('');
    const {error}=await supabase.rpc('update_order_status',{p_order_id:orderId,p_next_status:nextStatus,p_comment:'Updated from the MediGo pharmacy workspace'});
    if(error)setWorkspaceError(error.message);
    else setOrders(current=>current.map(order=>order.id===orderId?{...order,status:nextStatus}:order));
    setActionBusy(null);
  };
  const reviewPrescription=async(prescriptionId:string,orderId:string,decision:'verified'|'rejected')=>{const reason=(rejectionReasons[prescriptionId]||'').trim();if(decision==='rejected'&&!reason){setWorkspaceError('Add a clear rejection reason before rejecting a prescription.');return;}setActionBusy(prescriptionId);setWorkspaceError('');const {error}=await supabase.rpc('review_prescription',{p_prescription_id:prescriptionId,p_decision:decision,p_rejection_reason:decision==='rejected'?reason:null});if(error)setWorkspaceError(error.message);else{setPrescriptions(current=>current.map(item=>item.id===prescriptionId?{...item,status:decision}:item));setOrders(current=>current.map(order=>order.id===orderId?{...order,status:decision==='verified'?'prescription_verified':'rejected'}:order));}setActionBusy(null);};
  const openPrescription=async(filePath:string)=>{const popup=window.open('about:blank','_blank');if(!popup){setWorkspaceError('Allow pop-ups to open the private prescription securely.');return;}const {data,error}=await supabase.storage.from('prescriptions').createSignedUrl(filePath,60);if(error||!data?.signedUrl){popup.close();setWorkspaceError('The private prescription could not be opened.');return;}popup.location.href=data.signedUrl;};
  const reviewApplication=async(applicationId:string,decision:'approved'|'rejected')=>{const reason=(applicationReasons[applicationId]||'').trim();if(decision==='rejected'&&!reason){setWorkspaceError('Add a clear reason before rejecting a pharmacy application.');return;}setActionBusy(applicationId);setWorkspaceError('');const {error}=await supabase.rpc('review_pharmacy_application',{p_application_id:applicationId,p_decision:decision,p_rejection_reason:decision==='rejected'?reason:null});if(error)setWorkspaceError(error.message);else{const app=applications.find(item=>item.id===applicationId);setApplications(current=>current.map(item=>item.id===applicationId?{...item,status:decision,review_reason:decision==='rejected'?reason:null}:item));if(decision==='approved'&&app){setAdminStats(current=>({...current,pharmacies:current.pharmacies+1}));setPharmacies(current=>[{id:app.applicant_id,name:app.business_name,city:app.city,is_verified:true,is_open:false},...current].slice(0,12));}}setActionBusy(null);};
  const openLicenseDocument=async(filePath:string)=>{const popup=window.open('about:blank','_blank');if(!popup){setWorkspaceError('Allow pop-ups to open the private licence document.');return;}const {data,error}=await supabase.storage.from('pharmacy-licenses').createSignedUrl(filePath,60);if(error||!data?.signedUrl){popup.close();setWorkspaceError('The private licence document could not be opened.');return;}popup.location.href=data.signedUrl;};
  const togglePharmacyOpen=async()=>{if(!pharmacy?.is_verified)return;setActionBusy('pharmacy-open');setWorkspaceError('');const nextOpen=!pharmacy.is_open;const {error}=await supabase.rpc('set_pharmacy_open_status',{p_is_open:nextOpen});if(error)setWorkspaceError(error.message);else setPharmacy((current:any)=>({...current,is_open:nextOpen}));setActionBusy(null);};
  const saveInventory=async(event:FormEvent)=>{event.preventDefault();const stock=Number(inventoryStock),price=Number(inventoryPrice),mrp=inventoryMrp.trim()?Number(inventoryMrp):null;if(!pharmacy?.is_verified){setWorkspaceError('Only a verified pharmacy can manage live inventory.');return;}if(!inventoryMedicineId||!Number.isInteger(stock)||stock<0||!Number.isFinite(price)||price<=0||(mrp!==null&&(!Number.isFinite(mrp)||mrp<price))||!/^https?:\/\/\S+$/i.test(inventorySource.trim())){setWorkspaceError('Check medicine, stock, sale price, MRP and a valid HTTP(S) price-source URL.');return;}setInventoryBusy(true);setWorkspaceError('');setInventoryMessage('');const {data,error}=await supabase.from('pharmacy_inventory').upsert({pharmacy_id:session.user.id,medicine_id:inventoryMedicineId,stock_quantity:stock,is_available:stock>0,price,mrp,price_source_url:inventorySource.trim()},{onConflict:'pharmacy_id,medicine_id'}).select('medicine_id,stock_quantity,is_available,price,mrp,price_verified_at,price_source_url,medicine:medicines(name,brand,strength)').single();if(error)setWorkspaceError(error.message);else{setInventory(current=>[data,...current.filter(item=>item.medicine_id!==inventoryMedicineId)]);setInventoryMessage('Inventory saved. The price verification timestamp was recorded automatically.');setInventoryStock('0');setInventoryPrice('');setInventoryMrp('');setInventorySource('');}setInventoryBusy(false);};
  const reverifyInventoryPrice=async(medicineId:string)=>{setActionBusy(medicineId);setWorkspaceError('');const {data,error}=await supabase.from('pharmacy_inventory').update({price_verified_at:new Date().toISOString()}).eq('pharmacy_id',session.user.id).eq('medicine_id',medicineId).select('price_verified_at').single();if(error)setWorkspaceError(error.message);else{setInventory(current=>current.map(item=>item.medicine_id===medicineId?{...item,price_verified_at:data.price_verified_at}:item));setInventoryMessage('Price re-verified. The database recorded the current verification time.');}setActionBusy(null);};
  const statusLabel=(status:string)=>status.replaceAll('_',' ').replace(/^\w/,letter=>letter.toUpperCase());
  const nextAction=(status:string):{label:string;next:string}|null=>{
    if(status==='requested')return {label:'Accept order',next:'pharmacy_accepted'};
    if(status==='prescription_verified')return {label:'Accept order',next:'pharmacy_accepted'};
    if(status==='pharmacy_accepted')return {label:'Start preparing',next:'preparing'};
    if(status==='preparing')return {label:'Mark ready',next:'ready_for_pickup'};
    if(status==='ready_for_pickup')return {label:'Dispatch order',next:'out_for_delivery'};
    if(status==='out_for_delivery')return {label:'Mark delivered',next:'delivered'};
    return null;
  };

  if(loading)return <main className="page-wrap"><div className="empty-state">Checking secure workspace access…</div></main>;
  if(!session)return <main className="page-wrap"><div className="empty-state"><ShieldCheck size={34}/><h2>Sign in required</h2><p>Workspace access requires an authenticated account.</p><Link to="/login" className="button-primary">Sign in</Link></div></main>;
  if(error||!role)return <main className="page-wrap"><div className="empty-state"><ShieldCheck size={34}/><h2>Workspace setup pending</h2><p>{error||'Your account does not have an assigned workspace role.'}</p></div></main>;
  if(role!==kind&&role!=='admin')return <main className="page-wrap"><div className="empty-state"><ShieldCheck size={34}/><h2>Access restricted</h2><p>This account is not authorized to access the {kind} workspace.</p></div></main>;

  return <main className="page-wrap"><div className="workspace-header"><div><span className="eyebrow">MEDIGO OPERATIONS</span><h1>{kind==='pharmacy'?'Pharmacy workspace':'Platform administration'}</h1><p>Secure workspace · {session.user.email}</p></div><span className="live-pill"><i/> Authenticated</span></div>
    {workspaceError&&<div className="workspace-alert" role="alert">{workspaceError}</div>}
    {workspaceLoading?<div className="workspace-pending"><Activity size={26}/><p>Loading verified operational data…</p></div>:kind==='pharmacy'?(
      <><section className="workspace-pending pharmacy-profile-card"><div><span className="eyebrow">PHARMACY PROFILE</span><h2>{pharmacy?.name??'Pharmacy profile not found'}</h2><p>{pharmacy?.city??'Complete pharmacy onboarding to activate this workspace.'}</p></div><div className="pharmacy-profile-actions"><span className={`verification-state ${pharmacy?.is_verified?'verified':'pending'}`}>{pharmacy?.is_verified?'Verified':'Verification pending'}</span>{pharmacy?.is_verified&&<button className="button-secondary" disabled={actionBusy==='pharmacy-open'} onClick={()=>void togglePharmacyOpen()}>{actionBusy==='pharmacy-open'?'Updating…':pharmacy.is_open?'Pause new orders':'Accept new orders'}</button>}</div></section>
      {!pharmacy?.is_verified&&<div className="workspace-alert">Order actions stay locked until a licensed pharmacy profile is reviewed and verified.</div>}
      {pharmacy?.is_verified&&<section className="workspace-pending orders-panel inventory-panel"><div className="orders-panel-head"><div><span className="eyebrow">STOCK & PRICING</span><h2>Manage pharmacy inventory</h2></div><span className="live-pill"><i/> Pharmacy-specific</span></div><form className="inventory-form" onSubmit={saveInventory}><label>Medicine<select required value={inventoryMedicineId} onChange={event=>setInventoryMedicineId(event.target.value)}><option value="">Select catalogue medicine</option>{medicineOptions.map(item=><option key={item.id} value={item.id}>{item.name} · {item.strength}</option>)}</select></label><label>Stock quantity<input required type="number" min="0" max="100000" step="1" value={inventoryStock} onChange={event=>setInventoryStock(event.target.value)}/></label><label>Sale price (₹)<input required type="number" min="0.01" step="0.01" value={inventoryPrice} onChange={event=>setInventoryPrice(event.target.value)} placeholder="Enter verified price"/></label><label>MRP (₹)<input type="number" min="0.01" step="0.01" value={inventoryMrp} onChange={event=>setInventoryMrp(event.target.value)} placeholder="Optional"/></label><label className="inventory-source-field">Price source URL<input required type="url" value={inventorySource} onChange={event=>setInventorySource(event.target.value)} placeholder="https://official-product-or-pharmacy-source.in"/></label><button className="button-primary" type="submit" disabled={inventoryBusy||medicineOptions.length===0}>{inventoryBusy?'Saving…':'Save inventory & price'}</button></form>{inventoryMessage&&<p className="form-success" role="status">{inventoryMessage}</p>}{medicineOptions.length===0&&<p>No active medicine records are available in the platform catalogue yet.</p>}<div className="inventory-list">{inventory.length===0?<p>No inventory items added yet.</p>:inventory.map(item=><article className="inventory-row" key={item.medicine_id}><div><strong>{item.medicine?.name||'Catalogue medicine'}</strong><small>{item.medicine?.brand||''} · {item.medicine?.strength||''}</small></div><span>{item.stock_quantity} in stock</span><strong>₹{Number(item.price).toFixed(2)}</strong><div className="inventory-verification"><small>{item.price_verified_at?`Price checked ${new Date(item.price_verified_at).toLocaleDateString('en-IN')}`:'Price not verified'}</small><button className="button-secondary" disabled={actionBusy===item.medicine_id||!item.price_source_url} onClick={()=>void reverifyInventoryPrice(item.medicine_id)}>{actionBusy===item.medicine_id?'Checking…':'Re-verify price'}</button></div></article>)}</div></section>}
      <section className="workspace-pending orders-panel"><div className="orders-panel-head"><div><span className="eyebrow">FULFILMENT</span><h2>Recent orders</h2></div><span className="live-pill"><i/> Live updates</span></div>
        {orders.length===0?<p>No pharmacy orders yet. Orders will appear here after customers submit requests to this verified pharmacy.</p>:<div className="workspace-order-list">{orders.map(order=>{const action=nextAction(order.status);const prescription=prescriptions.find(item=>item.order_id===order.id&&item.status==='pending');return <article className="workspace-order-row" key={order.id}><div className="workspace-order-main"><strong>Order #{String(order.id).slice(0,8).toUpperCase()}</strong><small>{new Date(order.created_at).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</small></div><span className={`order-status status-${order.status}`}>{statusLabel(order.status)}</span><strong className="order-amount">₹{Number(order.total_amount).toFixed(2)}</strong><div className="workspace-order-line-items">{(orderItems[order.id]??[]).length?orderItems[order.id].map((item:any)=><div key={item.id}><span>{item.medicine?.name||'Medicine'} {item.medicine?.strength||''} × {item.quantity}</span><strong>₹{(Number(item.unit_price)*Number(item.quantity)).toFixed(2)}</strong></div>):<small>Item details unavailable</small>}</div><div className="workspace-order-actions">{order.status==='prescription_required'?prescription&&pharmacy?.is_verified?<div className="prescription-review-actions"><button className="button-secondary" onClick={()=>void openPrescription(prescription.file_path)}>View secure prescription</button><button className="button-secondary" disabled={actionBusy===prescription.id} onClick={()=>void reviewPrescription(prescription.id,order.id,'verified')}>{actionBusy===prescription.id?'Reviewing…':'Verify'}</button><input aria-label="Prescription rejection reason" value={rejectionReasons[prescription.id]||''} onChange={event=>setRejectionReasons(current=>({...current,[prescription.id]:event.target.value}))} placeholder="Reason if rejecting"/><button className="button-danger" disabled={actionBusy===prescription.id||!(rejectionReasons[prescription.id]||'').trim()} onClick={()=>void reviewPrescription(prescription.id,order.id,'rejected')}>Reject</button></div>:<small>Awaiting secure prescription upload</small>:action&&pharmacy?.is_verified?<button className="button-secondary" disabled={actionBusy===order.id} onClick={()=>void updateStatus(order.id,action.next)}>{actionBusy===order.id?'Updating…':action.label}</button>:<small>No action required</small>}</div></article>;})}</div>}
      </section></>
    ):(
      <><div className="admin-metric-grid"><div className="admin-metric"><span>Orders</span><strong>{adminStats.orders}</strong></div><div className="admin-metric"><span>Pharmacy profiles</span><strong>{adminStats.pharmacies}</strong></div><div className="admin-metric"><span>Medicine records</span><strong>{adminStats.medicines}</strong></div></div>
      <section className="workspace-pending orders-panel"><div className="orders-panel-head"><div><span className="eyebrow">PARTNER NETWORK</span><h2>Licence applications</h2></div><span className="live-pill"><i/> Live database</span></div>
        {applications.filter(item=>item.status==='pending').length===0?<p>No pharmacy applications are waiting for review.</p>:<div className="application-review-list">{applications.filter(item=>item.status==='pending').map(item=><article className="application-review-card" key={item.id}><div className="application-review-details"><strong>{item.business_name}</strong><small>Licence {item.license_number} · {item.city}, {item.state}</small><p>{item.address}{item.pincode?`, ${item.pincode}`:''} · {item.contact_phone}</p></div><div className="application-review-actions"><button className="button-secondary" onClick={()=>void openLicenseDocument(item.license_file_path)}><FileText size={14}/> View private licence</button><button className="button-secondary" disabled={actionBusy===item.id} onClick={()=>void reviewApplication(item.id,'approved')}>{actionBusy===item.id?'Reviewing…':'Approve & verify'}</button><input aria-label={`Rejection reason for ${item.business_name}`} value={applicationReasons[item.id]||''} onChange={event=>setApplicationReasons(current=>({...current,[item.id]:event.target.value}))} placeholder="Reason if rejecting"/><button className="button-danger" disabled={actionBusy===item.id||!(applicationReasons[item.id]||'').trim()} onClick={()=>void reviewApplication(item.id,'rejected')}>Reject</button></div></article>)}</div>}
        <p className="admin-review-note">Approve only after independently checking the original drug licence and matching the registered business details. Approval creates the pharmacy profile and grants the pharmacy role; it does not activate delivery or inventory automatically.</p>
      </section>
      <section className="workspace-pending orders-panel"><div className="orders-panel-head"><div><span className="eyebrow">VERIFIED PARTNERS</span><h2>Pharmacy profiles</h2></div></div>{pharmacies.length===0?<p>No verified pharmacy profiles yet.</p>:<div className="workspace-order-list">{pharmacies.map(item=><article className="workspace-order-row" key={item.id}><div className="workspace-order-main"><strong>{item.name}</strong><small>{item.city}</small></div><span className={`verification-state ${item.is_verified?'verified':'pending'}`}>{item.is_verified?'Verified':'Pending review'}</span><span className="workspace-order-meta">{item.is_open?'Open':'Closed'}</span></article>)}</div>}</section>
      <MedicineCatalogManager items={medicineRecords} onChange={setMedicineRecords}/></>
    )}
  </main>;
}

function Account({ session }: { session: any }) {
  const navigate=useNavigate();
  const [orders,setOrders]=useState<any[]>([]);
  const [orderEvents,setOrderEvents]=useState<Record<string,any[]>>({});
  const [expandedOrder,setExpandedOrder]=useState<string|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const statusLabels:Record<string,string>={prescription_required:'Prescription required',requested:'Request received',pharmacy_accepted:'Pharmacy accepted',prescription_verified:'Prescription verified',preparing:'Being prepared',ready_for_pickup:'Ready for pickup',out_for_delivery:'Out for delivery',delivered:'Delivered',cancelled:'Cancelled',rejected:'Not accepted'};
  useEffect(()=>{
    if(!session||!isSupabaseConfigured){setLoading(false);return;}
    let active=true;
    const load=async()=>{
      const {data,error}=await supabase.from('orders').select('id,status,total_amount,created_at,updated_at').eq('customer_id',session.user.id).order('created_at',{ascending:false}).limit(25);
      if(!active)return;
      if(error){setError('Order history is temporarily unavailable.');setLoading(false);return;}
      const nextOrders=data??[];
      setOrders(nextOrders);
      if(nextOrders.length){
        const {data:events,error:eventError}=await supabase.from('order_events').select('id,order_id,status,created_at').in('order_id',nextOrders.map((order:any)=>order.id)).order('created_at',{ascending:true});
        if(!active)return;
        if(eventError){setError('Order history is available, but the detailed timeline could not be loaded.');}
        else{
          const grouped:Record<string,any[]>={};
          (events??[]).forEach((event:any)=>{(grouped[event.order_id]??=[]).push(event);});
          setOrderEvents(grouped);
          setError('');
        }
      }else{setOrderEvents({});setError('');}
      setLoading(false);
    };
    void load();
    const channel=supabase.channel(`customer-orders-${session.user.id}`)
      .on('postgres_changes',{event:'*',schema:'public',table:'orders',filter:`customer_id=eq.${session.user.id}`},()=>{void load();})
      .on('postgres_changes',{event:'*',schema:'public',table:'order_events'},()=>{void load();})
      .subscribe();
    return()=>{active=false;void supabase.removeChannel(channel);};
  },[session]);
  if(!session)return <main className="page-wrap empty-state"><UserRound/><h2>Sign in to view your account</h2><Link to="/login" className="button-primary">Sign in</Link></main>;
  return <main className="page-wrap"><div className="workspace-header"><div><span className="eyebrow">YOUR MEDIGO ACCOUNT</span><h1>Welcome back.</h1><p>{session.user.email}</p></div><button className="button-secondary" onClick={async()=>{await supabase.auth.signOut();navigate('/');}}>Sign out</button></div><section className="workspace-pending account-orders"><div className="account-orders-head"><div><PackageCheck/><h2>Your orders</h2></div><span className="live-pill"><i/> Live updates</span></div>{loading?<p>Loading your order history…</p>:error&&orders.length===0?<p role="alert">{error}</p>:orders.length===0?<p>No orders yet. Once a verified pharmacy accepts an order, its status and updates will appear here.</p>:<div className="account-order-list">{orders.map(order=>{
    const events=orderEvents[order.id]??[];
    const timeline=events.length?events:[{id:`fallback-${order.id}`,status:order.status,created_at:order.updated_at||order.created_at}];
    const expanded=expandedOrder===order.id;
    return <article key={order.id} className="account-order-card">
      <div className="account-order-row"><div><strong>Order #{String(order.id).slice(0,8).toUpperCase()}</strong><small>{new Date(order.created_at).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</small></div><span className={`order-status status-${order.status}`}>{statusLabels[order.status]||order.status.replaceAll('_',' ')}</span><strong>₹{Number(order.total_amount).toFixed(2)}</strong></div>
      <button type="button" className="order-timeline-toggle" aria-expanded={expanded} onClick={()=>setExpandedOrder(expanded?null:order.id)}>{expanded?'Hide order updates':'View order updates'} <span>{expanded?'−':'+'}</span></button>
      {expanded&&<ol className="order-timeline">{timeline.map((event:any,index:number)=><li key={event.id} className={index===timeline.length-1?'current':''}><span className="order-timeline-dot"/><div><strong>{statusLabels[event.status]||event.status.replaceAll('_',' ')}</strong><small>{new Date(event.created_at).toLocaleString('en-IN',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'})}</small></div></li>)}</ol>}
    </article>;
  })}</div>}{error&&orders.length>0&&<p role="status" className="order-history-note">{error}</p>}</section></main>;
}

function Footer() {
  return <footer className="site-footer"><div className="footer-main"><div><Brand/><p>Thoughtful access to local pharmacy care. Built around clarity, trust and responsible fulfilment.</p></div><div><strong>Explore</strong><Link to="/catalog">Medicine catalogue</Link><Link to="/catalog">Wellness</Link><Link to="/catalog">Everyday care</Link></div><div><strong>For partners</strong><Link to="/pharmacy">Pharmacy workspace</Link><Link to="/admin">Administration</Link></div><div><strong>Need help?</strong><span>Support contact details coming soon</span><span>Help information will be published before launch.</span></div></div><div className="footer-bottom"><span>© 2026 MediGo. All rights reserved.</span><span>Demo catalogue · Availability and prices require pharmacy confirmation.</span></div></footer>;
}

function AppFrame() {
  const [cart,setCart]=useState<CartLine[]>(readCart); const [query,setQuery]=useState(''); const [savedIds,setSavedIds]=useState<string[]>(readSavedIds); const [products,setProducts]=useState<Product[]>(PRODUCTS); const [session,setSession]=useState<any>(null); const [authReady,setAuthReady]=useState(false);
  useEffect(()=>{try{localStorage.setItem('medigo-cart-v2',JSON.stringify(cart));}catch{/* Cart remains available for this session if storage is blocked. */}},[cart]);
  useEffect(()=>{const syncCart=(event:StorageEvent)=>{if(event.key==='medigo-cart-v2'||event.key===null)setCart(parseCart(event.newValue));};window.addEventListener('storage',syncCart);return()=>window.removeEventListener('storage',syncCart);},[]);
  useEffect(()=>{try{localStorage.setItem('medigo-saved-v1',JSON.stringify(savedIds));}catch{/* Saved items remain available for this session if storage is blocked. */}},[savedIds]);
  useEffect(()=>{const syncSaved=(event:StorageEvent)=>{if(event.key==='medigo-saved-v1'||event.key===null)setSavedIds(parseSavedIds(event.newValue));};window.addEventListener('storage',syncSaved);return()=>window.removeEventListener('storage',syncSaved);},[]);
  useEffect(()=>{if(!isSupabaseConfigured)return;let active=true;const load=async()=>{const {data,error}=await supabase.from('medicines').select('id,name,brand,strength,category,description,requires_prescription,image_url,image_source_url,product_source_url,front_image_url,back_image_url,front_image_verified,back_image_verified,front_image_source_url,back_image_source_url,composition,excipients,manufacturer,label_source_url,is_active,indicative_price_min,indicative_price_max,indicative_mrp,price_basis_label,indicative_price_source_url,price_checked_at,unit_request_allowed,unit_label,unit_request_max,unit_request_note').eq('is_active',true).order('name');if(!active||error||!data?.length)return;setProducts(data.map((item:any)=>({id:item.id,name:item.name,brand:item.brand||'Generic',strength:item.strength||'Pack details to be confirmed',category:item.category||'Everyday care',prescription:Boolean(item.requires_prescription),description:item.description||'Product details will be confirmed by the dispensing pharmacy.',price:null,art:'art-sage',imageUrl:item.front_image_url||item.image_url||undefined,imageSourceUrl:item.front_image_source_url||item.image_source_url||item.product_source_url||undefined,frontImageUrl:item.front_image_url||item.image_url||undefined,backImageUrl:item.back_image_url||undefined,frontImageVerified:Boolean(item.front_image_verified),backImageVerified:Boolean(item.back_image_verified),frontImageSourceUrl:item.front_image_source_url||item.image_source_url||undefined,backImageSourceUrl:item.back_image_source_url||undefined,composition:item.composition||undefined,excipients:item.excipients||undefined,manufacturer:item.manufacturer||undefined,labelSourceUrl:item.label_source_url||undefined,indicativePriceMin:item.indicative_price_min===null?undefined:Number(item.indicative_price_min),indicativePriceMax:item.indicative_price_max===null?undefined:Number(item.indicative_price_max),indicativeMrp:item.indicative_mrp===null?undefined:Number(item.indicative_mrp),pricePackLabel:item.price_basis_label||undefined,priceSourceUrl:item.indicative_price_source_url||undefined,priceCheckedAt:item.price_checked_at||undefined,unitRequestAllowed:Boolean(item.unit_request_allowed)&&!Boolean(item.requires_prescription),unitRequestMax:Number(item.unit_request_max)||0,unitLabel:item.unit_label||undefined,unitRequestNote:item.unit_request_note||undefined})));};void load();return()=>{active=false;};},[]);
  useEffect(()=>{if(!isSupabaseConfigured){setAuthReady(true);return;}supabase.auth.getSession().then(({data})=>{setSession(data.session);setAuthReady(true);});const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,next)=>setSession(next));return()=>subscription.unsubscribe();},[]);
  const addToCart=(product:Product,purchaseUnit:'pack'|'unit'='pack',quantity=1)=>setCart(prev=>{const found=prev.find(x=>x.id===product.id&&x.purchaseUnit===purchaseUnit);if(found)return prev.map(x=>x.id===product.id&&x.purchaseUnit===purchaseUnit?{...x,quantity:Math.min(50,x.quantity+quantity)}:x);return [...prev,{...product,quantity,purchaseUnit}];});
  const count=cart.reduce((n,x)=>n+x.quantity,0);
  const toggleSaved=(id:string)=>setSavedIds(current=>current.includes(id)?current.filter(item=>item!==id):[...current,id]);
  return <div className="app-shell"><a className="skip-link" href="#main-content">Skip to main content</a><Header count={count} savedCount={savedIds.length} query={query} setQuery={setQuery} signedIn={Boolean(session)}/><div className="environment-banner"><span/> Preview catalogue — live prices, pharmacy stock and order placement are not enabled.</div><div id="main-content" tabIndex={-1}><Routes>
    <Route path="/" element={<Home onAdd={addToCart} query={query} setQuery={setQuery} savedIds={savedIds} onToggleSaved={toggleSaved} products={products}/>}/>
    <Route path="/catalog" element={<Catalog onAdd={addToCart} query={query} setQuery={setQuery} savedIds={savedIds} onToggleSaved={toggleSaved} products={products}/>}/>
    <Route path="/saved" element={<SavedPage savedIds={savedIds} onAdd={addToCart} onToggleSaved={toggleSaved} products={products}/>}/>
    <Route path="/partner/apply" element={<PharmacyApplicationForm session={session}/>}/>
    <Route path="/product/:id" element={<ProductDetails onAdd={addToCart} products={products} savedIds={savedIds} onToggleSaved={toggleSaved} session={session}/>}/>
    <Route path="/cart" element={<CartPage cart={cart} setCart={setCart}/>}/>
    <Route path="/checkout" element={<Checkout cart={cart}/>}/>
    <Route path="/login" element={<AuthPage mode="login"/>}/>
    <Route path="/register" element={<AuthPage mode="register"/>}/>
    <Route path="/account" element={authReady?<Account session={session}/>:<main className="page-wrap">Loading account…</main>}/>
    <Route path="/pharmacy" element={<Workspace kind="pharmacy" session={session}/>}/>
    <Route path="/admin" element={<Workspace kind="admin" session={session}/>}/>
    <Route path="*" element={<main className="page-wrap empty-state"><h2>Page not found</h2><Link to="/">Return home</Link></main>}/>
  </Routes></div><Footer/></div>;
}

export default function App() {
  return <BrowserRouter><AppFrame/></BrowserRouter>;
}
