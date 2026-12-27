export const dosyalar=new Map();const ad=x=>typeof x==='string'?x:x.uri;
export const Paths={document:{uri:'dosya:'},cache:{uri:'onbellek:'}};
const icinde=u=>[...dosyalar.keys()].filter(k=>k.startsWith(u+'/'));
export class Directory{constructor(...p){this.uri=p.map(ad).join('/')}create(){}get exists(){return icinde(this.uri).length>0}list(){return icinde(this.uri).map(k=>new File(k))}}
export class File{constructor(...p){this.uri=p.map(ad).join('/')}get name(){return this.uri.split('/').at(-1)}get size(){const v=dosyalar.get(this.uri);return v.length/4*3-/=*$/.exec(v)[0].length}moveSync(to){if(dosyalar.has(to.uri))throw new Error('Dosya var');dosyalar.set(to.uri,dosyalar.get(this.uri));dosyalar.delete(this.uri)}get exists(){return dosyalar.has(this.uri)}async write(v){dosyalar.set(this.uri,v)}writeSync(v){dosyalar.set(this.uri,v)}textSync(){return dosyalar.get(this.uri)}async base64(){return dosyalar.get(this.uri)}delete(){dosyalar.delete(this.uri)}}
