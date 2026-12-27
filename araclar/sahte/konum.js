// acik: telefonun konumu; pencere: konum kapalıyken Google'ın penceresi kaç kez çıktı
export const konum={acik:true,pencere:0,izin:false,yer:{latitude:41.45,longitude:31.79},ad:'Zonguldak'};
const p=async()=>({granted:konum.izin});
export const requestForegroundPermissionsAsync=p,getForegroundPermissionsAsync=p,getBackgroundPermissionsAsync=p,Accuracy={Low:2};
export const hasServicesEnabledAsync=async()=>konum.acik,getLastKnownPositionAsync=async()=>konum.acik?{coords:konum.yer}:null,getCurrentPositionAsync=async o=>{if(konum.acik)return{coords:konum.yer};if(o?.mayShowUserSettingsDialog!==false)konum.pencere++;throw new Error('kapalı')},reverseGeocodeAsync=async()=>[{subregion:konum.ad}];
