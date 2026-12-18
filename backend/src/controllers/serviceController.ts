import { Context } from 'hono';
import pool from '../config/db';

// -------- In-room smart service requests (housekeeping / laundry / maintenance) --------
export const createServiceRequest = async (c: Context) => {
  try {
    const { room_number, service_type, description } = await c.req.json();
    const safeRoom = room_number || 'Visitor / Lobby';
    const query = `
      INSERT INTO service_requests (room_number, service_type, description)
      VALUES ($1, $2, $3) RETURNING *;
    `;
    const result = await pool.query(query, [safeRoom, service_type, description]);

    return c.json({ status: 'success', message: 'Service request sent to manager dashboard', data: result.rows[0] }, 201);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const getServiceRequests = async (c: Context) => {
  try {
    const result = await pool.query('SELECT * FROM service_requests ORDER BY created_at DESC');
    return c.json({ status: 'success', data: result.rows }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const updateServiceRequestStatus = async (c: Context) => {
  try {
    const id = c.req.param('id');
    const { status } = await c.req.json();
    const result = await pool.query(
      'UPDATE service_requests SET status = $1 WHERE id = $2 RETURNING *',
      [status, id]
    );
    if (result.rows.length === 0) {
      return c.json({ status: 'error', message: 'Service request not found' }, 404);
    }
    return c.json({ status: 'success', data: result.rows[0] }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

// -------- Intelligent Bilingual Hotel AI Concierge Chatbot --------
export const askChatbot = async (c: Context) => {
  try {
    const { message, lang: requestedLang } = await c.req.json();
    const rawMsg = (message || '').trim();
    const lower = rawMsg.toLowerCase();

    // Determine language:
    // If text contains Ge'ez script (\u1200-\u137F), default to Amharic.
    // If text contains English letters and no Ge'ez, use English.
    // Otherwise fall back to requestedLang.
    const hasGeez = /[\u1200-\u137F]/.test(rawMsg);
    const hasEnglishLetters = /[a-zA-Z]/.test(rawMsg);
    
    let isAmharic = requestedLang === 'am';
    if (hasGeez) {
      isAmharic = true;
    } else if (hasEnglishLetters && !hasGeez) {
      isAmharic = false;
    }

    let reply = isAmharic
      ? 'ስለጠየቁን እናመሰግናለን! ስለ ወርቃማው ሆቴል የክፍል ዋጋ፣ የሬስቶራንት ምግቦች፣ የኤርፖርት ትራንስፖርት ወይም የመግቢያ ሰዓት ማብራሪያ መስጠት እችላለሁ። ምን ማወቅ ይፈልጋሉ?'
      : "Thank you for reaching out! I'm here to assist with Golden Hotel reservations, room rates, restaurant menus, airport transfers, or check-in details. How can I help you today?";

    // 1. Greetings (including typos like "good moring", "morning", "selam", etc.)
    const isGreeting =
      lower.includes('ሰላም') ||
      lower.includes('ጤና') ||
      lower.includes('እንደምን') ||
      lower.includes('ታዲያስ') ||
      lower.includes('ሰላምታ') ||
      lower.includes('tadias') ||
      lower.includes('selam') ||
      lower.includes('hello') ||
      lower.includes('hi') ||
      lower.includes('hey') ||
      lower.includes('morning') ||
      lower.includes('moring') || // Common typo for morning
      lower.includes('afternoon') ||
      lower.includes('evening') ||
      lower.includes('greetings') ||
      lower.includes('how are you');

    // 2. Rooms & Pricing / Booking
    const isRoom =
      lower.includes('ክፍል') ||
      lower.includes('ዋጋ') ||
      lower.includes('አልጋ') ||
      lower.includes('ማስያዝ') ||
      lower.includes('መያዝ') ||
      lower.includes('ስዊት') ||
      lower.includes('room') ||
      lower.includes('rooms') ||
      lower.includes('price') ||
      lower.includes('prices') ||
      lower.includes('rate') ||
      lower.includes('rates') ||
      lower.includes('cost') ||
      lower.includes('book') ||
      lower.includes('booking') ||
      lower.includes('reservation') ||
      lower.includes('reserve') ||
      lower.includes('suite');

    // 3. Dining / Restaurant / Food & Drinks
    const isDining =
      lower.includes('ምግብ') ||
      lower.includes('መጠጥ') ||
      lower.includes('ቁርስ') ||
      lower.includes('ምሳ') ||
      lower.includes('እራት') ||
      lower.includes('ሬስቶራንት') ||
      lower.includes('ቡና') ||
      lower.includes('ወይን') ||
      lower.includes('ባር') ||
      lower.includes('food') ||
      lower.includes('dining') ||
      lower.includes('restaurant') ||
      lower.includes('eat') ||
      lower.includes('menu') ||
      lower.includes('drink') ||
      lower.includes('drinks') ||
      lower.includes('breakfast') ||
      lower.includes('lunch') ||
      lower.includes('dinner') ||
      lower.includes('coffee') ||
      lower.includes('wine') ||
      lower.includes('bar');

    // 4. Check-in & Check-out time
    const isCheckInOut =
      lower.includes('መግቢያ') ||
      lower.includes('መውጫ') ||
      lower.includes('ሰዓት') ||
      lower.includes('ቼክኢን') ||
      lower.includes('check-in') ||
      lower.includes('checkin') ||
      lower.includes('check out') ||
      lower.includes('checkout') ||
      lower.includes('time') ||
      lower.includes('hours');

    // 5. Airport Shuttle & Transport
    const isTransport =
      lower.includes('ኤርፖርት') ||
      lower.includes('ትራንስፖርት') ||
      lower.includes('ታክሲ') ||
      lower.includes('መኪና') ||
      lower.includes('ሊሙዚን') ||
      lower.includes('airport') ||
      lower.includes('shuttle') ||
      lower.includes('transfer') ||
      lower.includes('taxi') ||
      lower.includes('pickup') ||
      lower.includes('drop') ||
      lower.includes('car') ||
      lower.includes('limousine');

    // 6. Amenities & Services (Spa, Pool, Wi-Fi, Gym)
    const isAmenities =
      lower.includes('ስፓ') ||
      lower.includes('ማሳጅ') ||
      lower.includes('መዋኛ') ||
      lower.includes('ፑል') ||
      lower.includes('ዋይፋይ') ||
      lower.includes('ጂም') ||
      lower.includes('spa') ||
      lower.includes('massage') ||
      lower.includes('pool') ||
      lower.includes('swimming') ||
      lower.includes('wifi') ||
      lower.includes('gym') ||
      lower.includes('fitness');

    // 7. Payment methods (Telebirr, CBE, Cards)
    const isPayment =
      lower.includes('ቴሌብር') ||
      lower.includes('ክፍያ') ||
      lower.includes('ካርድ') ||
      lower.includes('ብር') ||
      lower.includes('telebirr') ||
      lower.includes('cbe') ||
      lower.includes('payment') ||
      lower.includes('pay') ||
      lower.includes('card') ||
      lower.includes('visa') ||
      lower.includes('cash');

    // 8. Overview, History & Background
    const isHistory =
      lower.includes('history') ||
      lower.includes('overview') ||
      lower.includes('about') ||
      lower.includes('story') ||
      lower.includes('background') ||
      lower.includes('origin') ||
      lower.includes('founded') ||
      lower.includes('founder') ||
      lower.includes('who are you') ||
      lower.includes('what is golden') ||
      lower.includes('tell me about') ||
      lower.includes('ታሪክ') ||
      lower.includes('መግለጫ') ||
      lower.includes('ስለ ሆቴሉ') ||
      lower.includes('ስለ ወርቃማው') ||
      lower.includes('ማን ናችሁ') ||
      lower.includes('ምንድነው') ||
      lower.includes('አመሰራረት') ||
      lower.includes('መቼ ተመሰረተ');

    // 9. Contact & Location
    const isContact =
      lower.includes('አድራሻ') ||
      lower.includes('ስልክ') ||
      lower.includes('የት') ||
      lower.includes('ኢሜይል') ||
      lower.includes('contact') ||
      lower.includes('phone') ||
      lower.includes('location') ||
      lower.includes('address') ||
      lower.includes('email') ||
      lower.includes('where');

    if (isHistory) {
      reply = isAmharic
        ? 'ወርቃማው ሆቴል (Golden Hotel & Resort) በአዲስ አበባ እምብርት ላይ የሚገኝ ባለ 5 ኮከብ የቅንጦት እና የኢትዮጵያ ንጉሣዊ መስተንግዶ መገለጫ ነው። ሆቴሉ የተመሰረተው የጥንታዊውን የኢትዮጵያ ንጉሣዊ የእንግዳ አቀባበል ቅርስ ከዓለምአቀፍ ዘመናዊ ምቾት ጋር በማጣመር ለእንግዶች የማይረሳ ቆይታ ለመፍጠር ነው። ሆቴላችን ውብና የተንጣለሉ ሱይቶች፣ የኦሬሊያ ሬስቶራንት እና ላውንጅ፣ የኢንፊኒቲ መዋኛ ገንዳ፣ የሮያል ስፓና ሳውና፣ የቪአይፒ ሊሙዚን ትራንስፖርት እና የደመቀ ባህላዊ መስተንግዶን ያካተተ የተሟላ መዳረሻ ነው።'
        : "Golden Hotel & Resort is a premier 5-star sanctuary of refined luxury and royal Ethiopian hospitality located in the heart of Addis Ababa. Founded with a vision to celebrate Ethiopia's rich cultural heritage alongside world-class contemporary elegance, Golden Hotel offers masterfully designed suites, our signature Aurelia gourmet restaurant, heated panoramic infinity pool, royal wellness spa, and chauffeured VIP transportation. We pride ourselves on legendary personalized service, timeless architecture, and unforgettable guest experiences.";
    } else if (isGreeting && !isRoom && !isDining && !isTransport && !isCheckInOut) {
      if (lower.includes('morning') || lower.includes('moring') || lower.includes('አደራችሁ') || lower.includes('አደሩ')) {
        reply = isAmharic
          ? 'እንደምን አደሩ! እንኳን ወደ ወርቃማው ሆቴል በደህና መጡ። ዛሬ በምን ላገልግልዎት?'
          : 'Good morning! Welcome to Golden Hotel. How can I assist you today with rooms, dining, or services?';
      } else if (lower.includes('evening') || lower.includes('አመሻችሁ')) {
        reply = isAmharic
          ? 'እንደምን አመሹ! እንኳን ወደ ወርቃማው ሆቴል በደህና መጡ። በምን ልርዳዎት?'
          : 'Good evening! Welcome to Golden Hotel. How may I assist you with your stay tonight?';
      } else if (lower.includes('afternoon') || lower.includes('ዋላችሁ')) {
        reply = isAmharic
          ? 'እንደምን ዋሉ! እንኳን ወደ ወርቃማው ሆቴል በደህና መጡ። በምን ልርዳዎት?'
          : 'Good afternoon! Welcome to Golden Hotel. How can I assist you today?';
      } else {
        reply = isAmharic
          ? 'ሰላም! እንኳን ወደ ወርቃማው ሆቴል በደህና መጡ። ስለ ክፍሎች ዋጋ፣ ምግብና መጠጥ ወይም የሆቴል መስተንግዶ በምን ልርዳዎት?'
          : 'Hello! Welcome to Golden Hotel. How can I assist you with rooms, dining, or hotel services today?';
      }
    } else if (isRoom) {
      reply = isAmharic
        ? 'የወርቃማው ሆቴል ክፍሎች ዋጋ ከ ETB 2,500/ሌሊት ጀምሮ ነው። ቁርስን ጨምሮ ፈጣን ዋይፋይና የ24 ሰዓት አገልግሎት ያካትታል። ከላይ ያለውን "ክፍል ይያዙ" የሚለውን ቁልፍ በመጫን በቀጥታ መመዝገብ ይችላሉ።'
        : 'Our luxury rooms start from ETB 2,500/night, including complimentary gourmet breakfast, high-speed Wi-Fi, and 24/7 room service. You can click "Book your stay" to reserve directly!';
    } else if (isDining) {
      reply = isAmharic
        ? 'የሆቴላችን ኦሬሊያ ሬስቶራንት እና ላውንጅ አለምአቀፍ ጣፋጭ ምግቦች፣ የሀበሻ ባህላዊ ድግሶች፣ ትኩስ መጠጦች እና ምርጥ ወይኖችን 24 ሰዓት ሙሉ ያቀርባል። በድረ-ገጹ ላይ በቀጥታ ወደ ትዕዛዝ ማከል ይችላሉ።'
        : 'Our Aurelia Restaurant & Lounge offers gourmet international dishes, traditional Ethiopian dining, craft beverages, and vintage cellar wines available 24/7. You can add items to your order directly on this page!';
    } else if (isCheckInOut) {
      reply = isAmharic
        ? 'የመግቢያ (Check-in) ሰዓት ከቀኑ 8:00 (2:00 PM) ሲሆን የመውጫ (Check-out) ሰዓት ደግሞ ረፋዱ 5:00 (11:00 AM) ነው። ቀደም ብሎ መግባት ወይም ማራዘም ሲፈልጉ በቅድሚያ ማሳወቅ ይችላሉ።'
        : 'Standard Check-in is at 2:00 PM, and Check-out is at 11:00 AM. Early check-in or late checkout can be accommodated upon advance request.';
    } else if (isTransport) {
      reply = isAmharic
        ? 'ከቦሌ አለምአቀፍ ኤርፖርት ወደ ሆቴላችን እና በተቃራኒው የ24 ሰዓት የቪአይፒ የኤርፖርት ትራንስፖርት እና የሊሙዚን አገልግሎት አለን። በ "ፈጣን አገልግሎት" ክፍል በቀጥታ መጠየቅ ይችላሉ።'
        : 'We provide 24/7 VIP airport shuttle and luxury limousine transfers between Bole International Airport and Golden Hotel. You can book a transfer directly via the Instant Services bar.';
    } else if (isAmenities) {
      reply = isAmharic
        ? 'እንግዶቻችን ነጻ ፈጣን ዋይፋይ፣ የሞቀ መዋኛ ገንዳ (Pool)፣ የስፓ እና ማሳጅ ማዕከል እንዲሁም ዘመናዊ ጂም መጠቀም ይችላሉ።'
        : 'Our guests enjoy high-speed fiber Wi-Fi, a heated outdoor pool, a full-service wellness spa & sauna, and a 24/7 fitness gymnasium.';
    } else if (isPayment) {
      reply = isAmharic
        ? 'ክፍያዎችን በቴሌብር (Telebirr)፣ በሲቢኢ ብር፣ በቪዛ እና ማስተርካርድ እንዲሁም በጥሬ ገንዘብ (ብር ወይም ዶላር) ደህንነቱ በተጠበቀ ሁኔታ መፈጸም ይችላሉ።'
        : 'We accept Telebirr, CBE Birr, credit/debit cards (Visa, MasterCard), and cash in ETB or USD with instant digital folio receipts.';
    } else if (isContact) {
      reply = isAmharic
        ? 'ወርቃማው ሆቴል የሚገኘው አዲስ አበባ፣ ኢትዮጵያ ውስጥ ነው። ስልክ፡ +251 911 000 777 | ኢሜይል፡ info@goldenhotel.et።'
        : 'Golden Hotel is located in Addis Ababa, Ethiopia. Phone: +251 911 000 777 | Email: info@goldenhotel.et.';
    }

    return c.json({ success: true, reply });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 500);
  }
};
