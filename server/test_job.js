import fetch from 'node-fetch';

const API_URL = 'http://localhost:5000/api/jobs';

const testJob = {
    customerId: '6977625b28234431b7c5cacc',
    vehicleId: '6977625c28234431b7c5cace',
    centerId: '6977572d28234431b7c5ca20',
    amount: 1500,
    date: '2026-01-26',
    jobDescription: 'Test Job via Script',
    parts: [
        { qty: 1, partNumber: 'P1', description: 'desc1', amount: 1000 }
    ],
    labors: [
        { description: 'work1', amount: 500 }
    ]
};

async function createJob() {
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(testJob)
        });

        if (response.ok) {
            const data = await response.json();
            console.log('SUCCESS: Job created:', data._id);
            console.log('Parts count:', data.parts?.length);
            console.log('Labors count:', data.labors?.length);
        } else {
            const text = await response.text();
            console.error('FAILURE:', response.status, text);
        }
    } catch (err) {
        console.error('ERROR:', err);
    }
}

createJob();
