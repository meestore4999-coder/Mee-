'use client';

import Link from 'next/link';
<<<<<<< HEAD
import {usePathname, useRouter} from 'next/navigation';
import {useEffect,useState} from 'react';
import {nav} from '../lib/stores';
import {useMEE} from '../lib/mee-context';
export default function Shell({children}:{children:React.ReactNode}){const path=usePathname();const router=useRouter();const {ready,configured,session,businessId,businessName,role,stores,activeStoreId,setActiveStoreId,signOut}=useMEE();const routePath=path.replace(/\/+$/,'')||'/';const assignedStore=role==='store_admin'?stores[0]:undefined;const [billingWorkspace,setBillingWorkspace]=useState<React.ReactNode|null>(null);const [productWorkspace,setProductWorkspace]=useState<React.ReactNode|null>(null);useEffect(()=>{if(routePath==='/billing'&&!billingWorkspace)setBillingWorkspace(children)},[path,children,billingWorkspace]);useEffect(()=>{if(routePath==='/products'&&!productWorkspace)setProductWorkspace(children)},[path,children,productWorkspace]);useEffect(()=>{if(ready&&session&&businessId&&role==='store_admin'&&assignedStore&&path==='/'){router.replace(`/stores/${assignedStore.id}`);}},[ready,session,businessId,role,assignedStore?.id,path,router]);if(!ready||!configured||!session||!businessId)return null;const active=stores.find(s=>s.id===activeStoreId);
 return <div className="app-shell"><aside className="sidebar"><div className="brand"><img src="/assets/mee-logo.png" alt="MEE"/><div><b>MEE</b><small>Multi-Store Management</small></div></div><div className="side-label">WORKSPACE</div><nav>{nav.filter(([label])=>role!=='store_admin'||['Dashboard','Products','Inventory','Barcode Generator','Storefront','Banners & Offers','Purchase','Sales / Billing','Customers','Suppliers','Expenses','Reports','Settings'].includes(label)).map(([label,href,icon])=>{const target=role==='store_admin'&&label==='Dashboard'&&assignedStore?`/stores/${assignedStore.id}`:href;const active=path===target||(label==='Sales / Billing'&&routePath==='/billing');return <Link key={label} href={target} className={`nav-item ${active?'active':''}`}><span className="nav-icon">{icon}</span><span>{label==='Sales / Billing'?'Billing':label}</span></Link>})}</nav><div className="sidebar-bottom"><div className="avatar">{(session.user.email||'M').slice(0,1).toUpperCase()}</div><div><b>{session.user.email}</b><small>{role.replace('_',' ')||'Member'}</small></div><button className="logout-button" onClick={()=>void signOut()}>Logout</button></div></aside><main className="main-area"><header className="topbar"><div className="mobile-brand">MEE <span>Multi-Store</span></div><div className="breadcrumb">{businessName} <span>/</span> {nav.find(n=>n[1]===path)?.[0]||'Dashboard'}</div><div className="top-actions">{role!=='store_admin'&&<select aria-label="Active store" className="store-switcher" value={activeStoreId} onChange={e=>setActiveStoreId(e.target.value)}><option value="">All stores</option>{stores.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select>}<span className="profile"><span className="avatar">{(session.user.email||'M').slice(0,1).toUpperCase()}</span><span><b>{session.user.email}</b><small>{active?.name||'All stores'}</small></span></span></div></header><div className={routePath==='/billing'||routePath==='/products'?'page-content route-workspace-hidden':'page-content'}>{routePath==='/billing'||routePath==='/products'?null:children}</div>{billingWorkspace&&<div className={routePath==='/billing'?'billing-persistent-current':'billing-persistent-cache'}>{billingWorkspace}</div>}{productWorkspace&&<div className={routePath==='/products'?'product-persistent-current':'product-persistent-cache'}>{productWorkspace}</div>}</main></div>}
=======
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { nav } from '../lib/stores';
import { useMEE } from '../lib/mee-context';
import { supabase } from '../lib/supabase';
import BillingWorkspace from './BillingWorkspace';
import ProductsWorkspace from './ProductsWorkspace';

type ScannedProduct = {
  id: string; name: string; brand: string | null; sku: string | null; barcode: string | null;
  selling_price: number; purchase_price: number; tax_rate: number; unit: string; image_url?: string | null;
  category_id?: string | null; store_id: string;
};

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { ready, configured, session, businessId, businessName, role, stores, activeStoreId, setActiveStoreId, signOut } = useMEE();
  const routePath = path.replace(/\/+$/,'') || '/';
  const assignedStore = role === 'store_admin' ? stores[0] : undefined;
  // Workspaces are owned here, not cached as Next.js route children.
  // This guarantees one React instance per module while preserving local form state.
  const [billingVisited, setBillingVisited] = useState(routePath === '/billing');
  const [productsVisited, setProductsVisited] = useState(routePath === '/products');
  const [quickAction, setQuickAction] = useState<'add-product' | 'create-bill' | null>(null);
  const runQuickAction = (action: 'add-product' | 'create-bill') => {
    setQuickAction(action);
    const targetPath = action === 'add-product' ? '/products' : '/billing';
    if (routePath !== targetPath) router.push(targetPath);
  };
  const scannerRef = useRef({ buffer: '', startedAt: 0, lastAt: 0, target: null as HTMLElement | null });
  const scanQueueRef = useRef<Promise<void>>(Promise.resolve());
  const db = supabase();

  // Mark a workspace as visited before paint. It then remains mounted exactly
  // once for the lifetime of Shell, even while another route is active.
  useLayoutEffect(() => {
    if (routePath === '/billing') setBillingVisited(true);
    if (routePath === '/products') setProductsVisited(true);
  }, [routePath]);
  useEffect(() => {
    if (ready && session && businessId && role === 'store_admin' && assignedStore && path === '/') {
      router.replace(`/stores/${assignedStore.id}`);
    }
  }, [ready, session, businessId, role, assignedStore?.id, path, router]);

  const handleBarcodeScan = useCallback(async (rawCode: string) => {
    const code = rawCode.trim();
    if (!code || !db || !businessId || !session) return;

    const columns = 'id,name,brand,sku,barcode,selling_price,purchase_price,tax_rate,unit,image_url,category_id,store_id';
    let rows: ScannedProduct[] = [];
    const barcodeResult = await db.from('products').select(columns).eq('barcode', code).eq('is_active', true).limit(10);
    const reportScanError = (message: string) => {
      if (routePath === '/billing' && billingVisited) window.dispatchEvent(new CustomEvent('mee-global-barcode-scan', { detail: { error: message, code } }));
      else window.alert(message);
    };
    if (barcodeResult.error) { reportScanError(barcodeResult.error.message); return; }
    rows = (barcodeResult.data || []) as ScannedProduct[];
    if (!rows.length) {
      const skuResult = await db.from('products').select(columns).eq('sku', code).eq('is_active', true).limit(10);
      if (skuResult.error) { reportScanError(skuResult.error.message); return; }
      rows = (skuResult.data || []) as ScannedProduct[];
    }
    if (!rows.length) {
      reportScanError(`Barcode / SKU ${code} kisi accessible active product mein nahi mila.`);
      return;
    }

    const allowedRows = rows.filter(product => stores.some(store => store.id === product.store_id));
    if (!allowedRows.length) {
      reportScanError('Is product ke store ka access aapke login mein nahi hai.');
      return;
    }
    let product: ScannedProduct | undefined;
    if (allowedRows.length === 1) product = allowedRows[0];
    else {
      const activeMatch = allowedRows.filter(item => item.store_id === activeStoreId);
      if (activeMatch.length === 1) product = activeMatch[0];
      else {
        const storeNames = Array.from(new Set(allowedRows.map(item => stores.find(s => s.id === item.store_id)?.name || 'Unknown Store')));
        reportScanError(`Barcode ${code} multiple stores mein registered hai: ${storeNames.join(', ')}. Duplicate barcode ko resolve karein.`);
        return;
      }
    }
    if (!product) return;

    const sourceStore = stores.find(item => item.id === product!.store_id);
    if (!sourceStore) return;
    let billingStore = sourceStore;
    if (role === 'super_admin' && sourceStore.category === 'utensils_hardware') {
      billingStore = stores.find(item => item.category === 'electrical_electronics' && Boolean((item.settings as any)?.central_billing_enabled))
        || stores.find(item => item.category === 'electrical_electronics')
        || sourceStore;
    }

    const payload = {
      code,
      targetStoreId: billingStore.id,
      sourceStoreId: sourceStore.id,
      product: { ...product, store_name: sourceStore.name, stock_qty: undefined }
    };
    if (billingVisited) {
      window.dispatchEvent(new CustomEvent('mee-global-barcode-scan', { detail: payload }));
      if (routePath !== '/billing') router.push(`/billing?storeId=${encodeURIComponent(billingStore.id)}`);
    } else {
      router.push(`/billing?storeId=${encodeURIComponent(billingStore.id)}&scan=${encodeURIComponent(code)}`);
    }
  }, [db, businessId, session, stores, activeStoreId, role, routePath, router, billingVisited]);

  // USB / wireless barcode scanners behave like a keyboard. Detect their fast
  // keystroke burst globally so scanning works even when the cashier is not
  // inside the Create Bill dialog. Ordinary typing remains untouched.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      const state = scannerRef.current;
      const now = performance.now();

      if (event.key === 'Enter') {
        const code = state.buffer;
        const duration = state.startedAt ? now - state.startedAt : Infinity;
        const isScannerBurst = code.length >= 6 && duration <= 1200 && state.lastAt > 0 && (now - state.lastAt) <= 180;
        scannerRef.current = { buffer: '', startedAt: 0, lastAt: 0, target: null };
        if (!isScannerBurst) return;
        event.preventDefault();
        event.stopPropagation();
        if (state.target instanceof HTMLInputElement) {
          const input = state.target;
          const currentValue = input.value;
          if (currentValue.endsWith(code)) {
            const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
            setter?.call(input, currentValue.slice(0, -code.length));
            input.dispatchEvent(new Event('input', { bubbles: true }));
          }
        }
        scanQueueRef.current = scanQueueRef.current.then(() => handleBarcodeScan(code)).catch((error: any) => { window.alert(error?.message || 'Barcode scan failed.'); });
        return;
      }

      if (event.key.length !== 1) {
        if (event.key === 'Escape') scannerRef.current = { buffer: '', startedAt: 0, lastAt: 0, target: null };
        return;
      }
      if (!state.lastAt || now - state.lastAt > 100) {
        scannerRef.current = { buffer: event.key, startedAt: now, lastAt: now, target };
      } else {
        state.buffer += event.key;
        state.lastAt = now;
        if (!state.target) state.target = target;
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [handleBarcodeScan]);

  if (!ready || !configured || !session || !businessId) return null;
  const active = stores.find(s => s.id === activeStoreId);

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><img src="/assets/mee-logo.png" alt="MEE"/><div><b>MEE</b><small>Multi-Store Management</small></div></div>
      <div className="side-label">WORKSPACE</div>
      <nav>{nav.filter(([label]) => role !== 'store_admin' || ['Dashboard','Products','Inventory','Barcode Generator','Storefront','Banners & Offers','Purchase','Sales / Billing','Customers','Suppliers','Expenses','Reports','Settings'].includes(label)).map(([label, href, icon]) => {
        const target = role === 'store_admin' && label === 'Dashboard' && assignedStore ? `/stores/${assignedStore.id}` : href;
        const activeLink = path === target || (label === 'Sales / Billing' && routePath === '/billing');
        return <Link key={label} href={target} className={`nav-item ${activeLink ? 'active' : ''}`}><span className="nav-icon">{icon}</span><span>{label === 'Sales / Billing' ? 'Billing' : label}</span></Link>;
      })}</nav>
      <div className="sidebar-bottom"><div className="avatar">{(session.user.email || 'M').slice(0,1).toUpperCase()}</div><div><b>{session.user.email}</b><small>{role.replace('_',' ') || 'Member'}</small></div><button className="logout-button" onClick={() => void signOut()}>Logout</button></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="mobile-brand">MEE <span>Multi-Store</span></div><div className="breadcrumb">{businessName} <span>/</span> {nav.find(n => n[1] === path)?.[0] || 'Dashboard'}</div><div className="header-quick-actions"><button type="button" className="header-quick-btn header-add-product" onClick={() => runQuickAction('add-product')}>＋ Add Product</button><button type="button" className="header-quick-btn header-create-bill" onClick={() => runQuickAction('create-bill')}>＋ Create Bill</button></div><div className="top-actions">{role !== 'store_admin' && <select aria-label="Active store" className="store-switcher" value={activeStoreId} onChange={e => setActiveStoreId(e.target.value)}><option value="">All stores</option>{stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>}<span className="profile"><span className="avatar">{(session.user.email || 'M').slice(0,1).toUpperCase()}</span><span><b>{session.user.email}</b><small>{active?.name || 'All stores'}</small></span></span></div></header>
      {routePath !== '/billing' && routePath !== '/products' && <div className="page-content">{children}</div>}
      {billingVisited && <div className="billing-persistent-workspace" key="persistent-billing-workspace"><div className={routePath === '/billing' ? 'billing-persistent-current' : 'billing-persistent-cache'}><BillingWorkspace quickAction={routePath === '/billing' ? quickAction : null} onQuickActionHandled={() => setQuickAction(null)} /></div></div>}
      {productsVisited && <div className="products-persistent-workspace" key="persistent-products-workspace"><div className={routePath === '/products' ? 'product-persistent-current' : 'product-persistent-cache'}><ProductsWorkspace quickAction={routePath === '/products' ? quickAction : null} onQuickActionHandled={() => setQuickAction(null)} /></div></div>}
    </main>
  </div>;
}
>>>>>>> a89742c (Update MEE software)
