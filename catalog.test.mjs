import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {priceFor} from './price.mjs'
const read=file=>JSON.parse(readFileSync(file))
const catalog=read('catalog.json'),views=read('views.json'),other=read('silver-photos.json')
test('Every product has a distinct slug, local photos and a positive price',()=>{
 assert.equal(new Set(catalog.map(p=>p.slug)).size,catalog.length)
 for(const p of catalog){
   assert.ok(p.price>0)
   const urls=other[p.slug]||Array.from({length:views[p.slug]},(_,i)=>'/products/'+p.slug+'-'+i+'.webp')
   assert.ok(urls.length)
   for(const url of urls)assert.ok(statSync('public'+url).size>0)
 }
})
test('Kundan model prices and admin adjustments',()=>{
 const p=catalog.find(p=>p.slug==='gs-elegant-kundan-pearl-drop-earrings-premium-german-silver')
 assert.equal(priceFor(p,'Model 1'),150)
 assert.equal(priceFor(p,'Model 2'),240)
 assert.equal(priceFor({...p,price:160},'Model 2'),250)
})
