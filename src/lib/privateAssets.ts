import { getStorage, ref, uploadBytes, getBlob, deleteObject } from 'firebase/storage';
import { getApps } from 'firebase/app';
import './firebase';
import type { AssetRecord, LibraryFolder } from '../types/platform';
const storage = getStorage(getApps()[0]);
const allowed = ['image/jpeg','image/png','image/webp','image/gif','application/pdf','video/mp4'];
export async function uploadPrivateAsset(uid: string, restaurantId: string, folder: LibraryFolder, file: File): Promise<AssetRecord> {
 if (!allowed.includes(file.type) || file.size <= 0 || file.size > 5*1024*1024) throw new Error('Unsupported file or file exceeds 5 MB');
 const assetId=crypto.randomUUID();
 const storagePath=`users/${uid}/restaurants/${restaurantId}/${folder}/${assetId}`;
 await uploadBytes(ref(storage,storagePath),file,{contentType:file.type});
 return {assetId,restaurantId,ownerId:uid,name:file.name.slice(0,180),folder,mimeType:file.type,sizeBytes:file.size,storagePath,previewUrl:'',tags:folder,createdAtIso:new Date().toISOString()};
}
export async function privatePreview(a: AssetRecord) {
 if (!a.storagePath || !a.mimeType.startsWith('image/')) return '';
 return URL.createObjectURL(await getBlob(ref(storage,a.storagePath),5*1024*1024));
}
export async function removePrivateAsset(a: AssetRecord) { if(a.storagePath) await deleteObject(ref(storage,a.storagePath)); }
