import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';

export async function uploadUserPhoto(uid: string, file: Blob): Promise<string> {
    const storage = getStorage();
    const photoRef = ref(storage, `user_photos/${uid}`);
    await uploadBytes(photoRef, file);
    const photoUrl = await getDownloadURL(photoRef);

    // Optionally update user profile in Firestore
    const db = getFirestore();
    await updateDoc(doc(db, 'users', uid), { photoUrl });

    return photoUrl;
}
