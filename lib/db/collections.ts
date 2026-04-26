import clientPromise from "./db";

export async function getCollections() {
    const client = await clientPromise;
    const db = client.db(process.env.DB_NAME);

    return {
        users: db.collection("users"),
        pathology: db.collection("pathology"),
        languages: db.collection("languages"),
        aboutApp: db.collection("aboutApp"),
        guides: db.collection("guides"),
        phases: db.collection("phases"),
        home: db.collection("home"),
        settings: db.collection("settings"),
        tracking: db.collection("tracking"),
        guidesBackground: db.collection("guidesBackground"),
        privacyPolicy: db.collection("privacyPolicy"),
        termsConditions: db.collection("termsConditions"),
        authBackground: db.collection("authBackground"),
        recoveryProgress: db.collection("recoveryProgress")
    };
}