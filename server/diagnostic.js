import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:5000/api';

async function checkHealth() {
    console.log('--- DIAGNOSTIC START ---');
    try {
        console.log(`Checking API at: ${BASE_URL}`);

        // 1. Check Root (may 404 but should connect)
        try {
            const rootRes = await fetch('http://localhost:5000/');
            console.log(`[PASS] Server Root: ${rootRes.status} ${rootRes.statusText}`);
        } catch (e) {
            console.log(`[FAIL] Server Root: ${e.message}`);
        }

        // 2. Check Vehicles
        try {
            const vRes = await fetch(`${BASE_URL}/vehicles`);
            if (vRes.ok) {
                const data = await vRes.json();
                console.log(`[PASS] Vehicles API: OK (Count: ${Array.isArray(data) ? data.length : 'Not Array'})`);
            } else {
                console.log(`[FAIL] Vehicles API: ${vRes.status}`);
            }
        } catch (e) {
            console.log(`[FAIL] Vehicles API connection: ${e.message}`);
        }

        // 3. Check Service Centers
        try {
            const scRes = await fetch(`${BASE_URL}/service-centers`);
            if (scRes.ok) {
                const data = await scRes.json();
                console.log(`[PASS] Centers API: OK (Count: ${Array.isArray(data) ? data.length : 'Not Array'})`);
            } else {
                console.log(`[FAIL] Centers API: ${scRes.status}`);
            }
        } catch (e) {
            console.log(`[FAIL] Centers API connection: ${e.message}`);
        }

    } catch (err) {
        console.error('Diagnostic Script Error:', err);
    }
    console.log('--- DIAGNOSTIC END ---');
}

checkHealth();
