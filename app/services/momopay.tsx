import * as WebBrowser from 'expo-web-browser';
import 'react-native-url-polyfill/auto';
import uuid from 'react-native-uuid';
const API_BASE_URL = 'https://sandbox.momodeveloper.mtn.com';
const API_USER_ID = 'd31521ee-40f7-4b3b-9daf-bebd3958a5c3';
const API_KEY = '563ac503e1584b989843954852dd2a2c';
const SUBSCRIPTION_KEY='9e577bbc8fce45a1814805779537d219'

interface Payer {
  partyIdType: string;
  partyId: string;
}

interface RequestToPayBody {
  amount: string;
  currency: string;
  externalId: string;
  payer: Payer;
  payerMessage: string;
  payeeNote: string;
}

// Update your interface to include referenceId
interface PaymentStatusResponse {
  amount?: string;
  currency?: string;
  financialTransactionId?: string;
  externalId?: string;
  payer?: Payer;
  status?: string;
  referenceId?: string; // Add this line
  reason?: {
    code: string;
    message: string;
  };
}

interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export const getAccessToken = async (): Promise<string> => {
  try {
    const authString = `${API_USER_ID}:${API_KEY}`;
    const authHeader = `Basic ${Buffer.from(authString).toString('base64')}`;
    
    console.log('Attempting to get access token...');
    console.log('Auth header:', authHeader); // Log the generated auth header

    const response = await fetch(`${API_BASE_URL}/collection/token/`, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': SUBSCRIPTION_KEY,
        'Authorization': authHeader,
        'Content-Length': '0' // Required header
      }
    });

    console.log('Token response status:', response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Token request failed:', errorText);
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data: TokenResponse = await response.json();
    console.log('Successfully received token:', data.access_token); // Log the token
    return data.access_token;
    
  } catch (error) {
    console.error('Full error getting access token:', error);
    throw error;
  }
};


export const requestToPay = async (
  amount: number,
  phoneNumber: string,
  externalId: string
): Promise<PaymentStatusResponse> => {
  try {
    const referenceId = uuid.v4(); // Generate proper UUID

    const requestBody = {
      amount: amount.toFixed(0),
      currency: 'EUR',
      externalId: externalId,
      payer: {
        partyIdType: 'MSISDN',
        partyId: phoneNumber.startsWith('250') ? phoneNumber : `250${phoneNumber}`
      },
      payerMessage: 'WaterQTS Payment',
      payeeNote: 'Thank you'
    };

    const response = await fetch(`${API_BASE_URL}/collection/v1_0/requesttopay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Reference-Id': referenceId,
        'X-Target-Environment': 'sandbox',
        'Ocp-Apim-Subscription-Key': SUBSCRIPTION_KEY,
        'Authorization': `Bearer ${await getAccessToken()}`
      },
      body: JSON.stringify(requestBody)
    });

    if (response.status === 202) {
      return { status: 'PENDING', referenceId };
    }

    throw new Error(`Payment failed: ${await response.text()}`);
  } catch (error) {
    console.error('Payment error:', error);
    throw error;
  }
};


export const checkPaymentStatus = async (
  referenceId: string,
  accessToken: string
): Promise<PaymentStatusResponse> => {
  try {
    const response = await fetch(`${API_BASE_URL}/collection/v1_0/requesttopay/${referenceId}`, {
      method: 'GET',
      headers: {
        'X-Target-Environment': 'sandbox',
        'Ocp-Apim-Subscription-Key': SUBSCRIPTION_KEY,
        'Authorization': `Bearer ${accessToken}`
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    
    // Log payment details to console
    console.log('Payment Status:', {
      phoneNumber: result.payer?.partyId || 'N/A',
      date: new Date().toISOString(),
      amount: result.amount || 'N/A',
      currency: result.currency || 'N/A',
      status: result.status || 'N/A',
      referenceId: referenceId
    });

    return result;
    
  } catch (error) {
    console.error('Error checking payment status:', error);
    throw error;
  }
};