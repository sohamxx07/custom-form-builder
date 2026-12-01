/**
 * Dynamically loads the Razorpay checkout script into document.head/body.
 * Returns a promise resolving to true if loaded or window.Razorpay is available,
 * or false if loading fails.
 */
export const loadRazorpay = () => {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      resolve(true);
      return;
    }

    const existingScript = document.getElementById('razorpay-checkout-script');
    if (existingScript) {
      existingScript.onload = () => resolve(true);
      existingScript.onerror = () => resolve(false);
      return;
    }
    
    const script = document.createElement('script');
    script.id = 'razorpay-checkout-script';
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      console.error('Failed to load Razorpay checkout.js script.');
      resolve(false);
    };

    document.body.appendChild(script);
  });
};

export default loadRazorpay;
