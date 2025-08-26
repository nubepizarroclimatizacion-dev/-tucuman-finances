# Firebase Studio

This is a NextJS starter in Firebase Studio.

To get started, take a look at src/app/page.tsx.

## Seeding Initial Data

To populate Firestore with initial settings and demo data, run the following command:

```bash
npm run seed
```

This will:
1. Create or update the `settings/global` document with application defaults (payment conditions, statuses, priorities, etc.).
2. Create a few sample providers in the `proveedores` collection.

The script is idempotent, meaning you can run it multiple times without creating duplicate data. It uses the Firebase Admin SDK and requires your service account credentials to be set up in your environment variables.
