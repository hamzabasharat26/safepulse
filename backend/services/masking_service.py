def mask_email(email: str) -> str:
    if not email or '@' not in email:
        return '••••@••••'
    try:
        local, domain = email.split('@', 1)
        show = min(2, len(local))
        return f"{local[:show]}{'•' * max(3, len(local) - show)}@{domain}"
    except Exception:
        return '••••@••••'

def mask_phone(phone: str) -> str:
    if not phone: 
        return '•••• ••••'
    
    # Extract only digits
    digits = ''.join(c for c in phone if c.isdigit())
    if len(digits) < 7: 
        return '•' * len(digits)
        
    country_len = len(digits) - 10 if len(digits) > 10 else 0
    country = digits[:country_len]
    mid = '•' * (len(digits) - country_len - 2)
    last2 = digits[-2:]
    
    if country:
        return f"+{country} {mid}{last2}"
    else:
        return f"{mid}{last2}"
