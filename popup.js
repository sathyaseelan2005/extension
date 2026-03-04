document.addEventListener('DOMContentLoaded', () => {
  const sanitizeBtn = document.getElementById('sanitizeBtn');
  const inputCode = document.getElementById('inputCode');
  const outputCode = document.getElementById('outputCode');
  const status = document.getElementById('status');

  sanitizeBtn.addEventListener('click', () => {
    const raw = inputCode.value;
    if (!raw) {
      // Using a nice red from the dark theme palette
      showStatus('Please enter some code', '#f87171');
      return;
    }

    // First mask sensitive data
    const masked = maskSensitiveData(raw);
    outputCode.value = masked;

    // Try to copy to clipboard
    navigator.clipboard.writeText(masked).then(() => {
      // Nice green
      showStatus('Sanitized & copied to clipboard!', '#34d399');
    }).catch(err => {
      console.warn('Clipboard write failed, possibly due to focus:', err);
      // Fallback message if clipboard fails (common in some browser contexts)
      showStatus('Sanitized! (Manually copy the result)', '#fbbf24');
    });
  });

  function maskSensitiveData(text) {
    let code = text;

    // --- A. Pattern-Based Masking (Formats we can recognize anywhere) ---

    // 1. Email masking -> abc@gmail.com
    code = code.replace(
      /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-z]{2,}\b/g,
      "abc@gmail.com"
    );

    // 2. Phone number masking
    // Matches: +91 9562963937, 9876543210, 123-456-7890
    code = code.replace(
      /(?:(?:\+|00)\d{1,3}[\s-]?)?(\d{10}|\d{3}[-\s]\d{3}[-\s]\d{4})\b/g,
      "+XX XXXXXXXXXX"
    );

    // 3. IPv4 Address
    code = code.replace(
      /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
      "xxx.xxx.xxx.xxx"
    );

    // 4. Financial: Credit/Debit Card Numbers (13-19 digits, optional spaces/dashes)
    code = code.replace(
      /\b(?:\d[ -]*?){13,19}\b/g,
      "XXXX-XXXX-XXXX-XXXX"
    );

    // 5. Financial: UPI ID (e.g., name@okicici)
    code = code.replace(
      /\b[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}\b(?!\.)/g,
      "user@upi"
    );

    // 6. Identity: Indian PAN (5 letters, 4 digits, 1 letter)
    code = code.replace(
      /\b[A-Z]{5}[0-9]{4}[A-Z]{1}\b/g,
      "<PAN_REDACTED>"
    );

    // 7. Identity: Aadhaar (12 digits, optional spaces)
    code = code.replace(
      /\b\d{4}\s?\d{4}\s?\d{4}\b/g,
      "<AADHAAR_REDACTED>"
    );

    // 8. JWT Tokens
    code = code.replace(
      /eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+/g,
      "<JWT_REMOVED>"
    );

    // --- B. Context/Key-Based Masking (Values for specific keys) ---

    // List of keys to target (Case insensitive regex will be built from this)
    const sensitiveKeys = [
      // Identity
      "name", "firstname", "lastname", "fullname", "username", "user_name",
      "dob", "birthdate", "birth_date", "gender", "religion",
      // Contact / Location
      "address", "city", "country", "billing_address",
      // Auth / Security
      "password", "pwd", "pass", "secret", "token", "api_key", "apikey", "api key",
      "session_id", "refresh_token", "access_token", "auth_token", "bearer_token",
      "jwt", "jwt_token", "id_token", "otp", "security_answer", "jst_token",
      // Financial
      "cvv", "cvc", "pin", "bank_account", "account_number", "ifsc"
    ];

    // Construct regex: Looks for (prefix + key) followed by separators [: =] then quotes ["'] then value
    // Matches: "my_password": "value"  OR  apiKey = 'value'
    // Modified to allow prefixes like 'my_api_key' using [\w-]*?
    const keyPattern = new RegExp(
      `(["']?)(\\b[\\w-]*?(?:${sensitiveKeys.join('|')})\\b)(["']?\\s*[:=]\\s*)(["'])([^"']*)(["'])`,
      'gi'
    );

    code = code.replace(keyPattern, (match, q1, key, sep, q2, value, q3) => {
      return `${q1}${key}${sep}${q2}********${q3}`;
    });

    return code;
  }

  function sanitizeHtml(text) {
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, (m) => map[m]);
  }

  let statusTimeout;
  function showStatus(msg, color) {
    clearTimeout(statusTimeout);
    status.textContent = msg;
    status.style.color = color || '#34d399';
    status.style.opacity = '1';

    statusTimeout = setTimeout(() => {
      status.style.opacity = '0';
      setTimeout(() => {
        if (getComputedStyle(status).opacity === '0') {
          status.textContent = '';
        }
      }, 300);
    }, 3000);
  }
});
