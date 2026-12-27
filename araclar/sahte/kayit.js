export const depo=new Map();export default {getItem:async k=>depo.get(k)??null,setItem:async(k,v)=>{depo.set(k,v)},removeItem:async k=>{depo.delete(k)},getAllKeys:async()=>[...depo.keys()]}
