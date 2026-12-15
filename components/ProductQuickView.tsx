'use client';

import {useEffect,useState} from 'react';

type QuickViewProduct=Record<string,any>;
type QuickViewMovement={id:string;movement_type:string;quantity_delta:number;unit_cost?:number;notes?:string|null;created_at:string};

const money=(value:any)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(Number(value||0));
const labelize=(value:string)=>value.replace(/_/g,' ').replace(/\b\w/g,char=>char.toUpperCase());

export default function ProductQuickView({product,stock,storeName,onClose,onPrimary,primaryLabel='Add to Cart',primaryDisabled=false,showCost=true,movements=[]}:{product:QuickViewProduct;stock?:number;storeName?:string;onClose:()=>void;onPrimary?:()=>void;primaryLabel?:string;primaryDisabled?:boolean;showCost?:boolean;movements?:QuickViewMovement[]}){
 const [zoom,setZoom]=useState(1);
 useEffect(()=>{const onKey=(event:KeyboardEvent)=>{if(event.key==='Escape')onClose();if(event.key==='+'||event.key==='=')setZoom(value=>Math.min(3,value+.25));if(event.key==='-')setZoom(value=>Math.max(1,value-.25))};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[onClose]);
 const attrs=product.attributes&&typeof product.attributes==='object'?Object.entries(product.attributes).filter(([,value])=>value!==null&&value!==undefined&&String(value).trim()!==''):[];
 const category=product.categories?.name||product.category_name||product.category||'';
 const quantity=stock??Number(product.stock??product.quantity??0);
 const specs=[['Brand',product.brand],['Category',category],['SKU',product.sku],['Barcode',product.barcode],['Model number',product.model_number||product.attributes?.model_number],['Unit',product.unit],['GST / Tax',product.tax_rate!=null?Number(product.tax_rate)+'%':null],['Minimum stock',product.min_stock],['Warranty',product.warranty_months||product.attributes?.warranty_months?String(product.warranty_months||product.attributes?.warranty_months)+' months':null],['Size',product.size||product.attributes?.size],['Colour',product.color||product.attributes?.color],['Material',product.material||product.attributes?.material],['Capacity / Dimensions',product.capacity||product.attributes?.capacity]];
 return <div className="mee-product-quickview-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)onClose()}}>
  <section className="mee-product-quickview" role="dialog" aria-modal="true" aria-labelledby="mee-product-quickview-title">
   <header className="mee-product-quickview-header"><div><p className="eyebrow">PRODUCT DETAILS{storeName?' · '+storeName:''}</p><h2 id="mee-product-quickview-title">{product.name||'Product'}</h2><p className="muted">Product overview, pricing and availability</p></div><button type="button" className="mee-product-quickview-close" aria-label="Close product details" onClick={onClose}>×</button></header>
   <div className="mee-product-quickview-content">
    <div className="mee-product-quickview-visual"><div className="mee-product-quickview-image-stage"><button type="button" className="mee-product-quickview-image-button" aria-label="Zoom product image" onClick={()=>setZoom(value=>value>=2.75?1:Math.min(3,value+.5))}>{product.image_url?<img src={product.image_url} alt={product.name||'Product image'} style={{transform:'scale('+zoom+')'}}/>:<span className="mee-product-quickview-no-image">📦</span>}</button><div className="mee-product-quickview-zoom"><button type="button" aria-label="Zoom out" disabled={zoom<=1} onClick={()=>setZoom(value=>Math.max(1,value-.25))}>−</button><span>{Math.round(zoom*100)}%</span><button type="button" aria-label="Zoom in" disabled={zoom>=3} onClick={()=>setZoom(value=>Math.min(3,value+.25))}>＋</button><button type="button" onClick={()=>setZoom(1)}>Reset</button></div></div>
     <div className="mee-product-quickview-price"><span>Selling price</span><strong>{money(product.selling_price)}</strong>{Number(product.mrp||0)>Number(product.selling_price||0)&&<small>MRP {money(product.mrp)}</small>}</div>
    </div>
    <div className="mee-product-quickview-details">
     <div className="mee-product-quickview-stock"><span>Available stock</span><strong>{Number(quantity).toLocaleString('en-IN')} <small>{product.unit||'units'}</small></strong><em className={quantity<=0?'out':Number(product.min_stock||0)>0&&quantity<=Number(product.min_stock)?'low':'in'}>{quantity<=0?'Out of stock':Number(product.min_stock||0)>0&&quantity<=Number(product.min_stock)?'Low stock':'In stock'}</em></div>
     <div className="mee-product-quickview-specs">{specs.filter(([,value])=>value!==null&&value!==undefined&&String(value)!=='').map(([label,value])=><div key={String(label)}><span>{label}</span><b>{String(value)}</b></div>)}{showCost&&product.purchase_price!=null&&<div><span>Purchase price</span><b>{money(product.purchase_price)}</b></div>}{showCost&&product.wholesale_price!=null&&<div><span>Wholesale price</span><b>{money(product.wholesale_price)}</b></div>}</div>
     {product.description&&<div className="mee-product-quickview-description"><b>Description</b><p>{product.description}</p></div>}
     {attrs.length>0&&<div className="mee-product-quickview-description"><b>Additional specifications</b><div className="mee-product-quickview-specs">{attrs.map(([key,value])=><div key={key}><span>{labelize(key)}</span><b>{String(value)}</b></div>)}</div></div>}
     {movements.length>0&&<div className="mee-product-quickview-movements"><b>Recent stock activity</b>{movements.slice(0,6).map(move=><div key={move.id}><span>{labelize(move.movement_type)} · {new Date(move.created_at).toLocaleDateString('en-IN')}</span><strong className={Number(move.quantity_delta)<0?'negative':'positive'}>{Number(move.quantity_delta)>0?'+':''}{Number(move.quantity_delta)}</strong></div>)}</div>}
    </div>
   </div>
   <footer className="mee-product-quickview-footer"><span>{product.is_active===false?'Inactive product':'Product information'}</span><div>{onPrimary&&<button type="button" className="btn btn-primary" disabled={primaryDisabled} onClick={onPrimary}>{primaryLabel}</button>}<button type="button" className="btn btn-outline" onClick={onClose}>Close</button></div></footer>
  </section>
 </div>
}
