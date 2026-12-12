/**
 * Kader Boly Analytics Tracking Pixel
 * GDPR-compliant cookie-based analytics
 */

(function() {
  'use strict';

  // Configuration
  const CONFIG = {
    apiEndpoint: '/api/analytics/track',
    consentEndpoint: '/api/analytics/consent',
    cookiePrefix: '_kb_',
    sessionTimeout: 30 * 60 * 1000, // 30 minutes
    visitorCookieExpiry: 365, // days
    sessionCookieExpiry: 1, // days
    consentCookieExpiry: 365, // days
  };

  // Check if consent is given
  function hasConsent() {
    const consent = getCookie(CONFIG.cookiePrefix + 'consent');
    return consent === 'true';
  }

  // Cookie utilities
  function setCookie(name, value, days) {
    const expires = new Date();
    expires.setTime(expires.getTime() + (days * 24 * 60 * 60 * 1000));
    document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/;SameSite=Lax`;
  }

  function getCookie(name) {
    const nameEQ = name + '=';
    const ca = document.cookie.split(';');
    for (let i = 0; i < ca.length; i++) {
      let c = ca[i];
      while (c.charAt(0) === ' ') c = c.substring(1, c.length);
      if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length);
    }
    return null;
  }

  function deleteCookie(name) {
    document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;`;
  }

  // Generate unique ID
  function generateId() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  // Get or create visitor ID
  function getVisitorId() {
    let visitorId = getCookie(CONFIG.cookiePrefix + 'visitor_id');
    if (!visitorId) {
      visitorId = generateId();
      setCookie(CONFIG.cookiePrefix + 'visitor_id', visitorId, CONFIG.visitorCookieExpiry);
    }
    return visitorId;
  }

  /**
   * Meta match signals for the Conversions API relay.
   * _fbp is set by the Meta Pixel; _fbc is set by the pixel when the landing URL has ?fbclid=.
   * If the pixel has not written _fbc yet we derive it from fbclid (fb.1.<ms>.<fbclid>) and persist
   * it so later events in the visit carry the same click id. Only called once consent is given.
   */
  function getMetaIdentifiers() {
    var fbp = getCookie('_fbp');
    var fbc = getCookie('_fbc');
    if (!fbc) {
      try {
        var fbclid = new URLSearchParams(window.location.search).get('fbclid');
        if (fbclid) {
          fbc = 'fb.1.' + Date.now() + '.' + fbclid;
          setCookie('_fbc', fbc, 90);
        }
      } catch (e) {
        /* ignore */
      }
    }
    var ids = {};
    if (fbp) ids.fbp = fbp;
    if (fbc) ids.fbc = fbc;
    return ids;
  }

  /** Feed-aligned catalog id for a cart line; mirrors resolveContentId in facebook-content.ts. */
  function lineContentId(line) {
    if (!line) return null;
    var keys = ['contentId', 'variantSku', 'productId', 'id'];
    for (var i = 0; i < keys.length; i++) {
      var v = line[keys[i]];
      if (typeof v === 'string' && v.trim()) return v.trim();
    }
    return null;
  }

  // Get or create session ID
  function getSessionId() {
    let sessionId = getCookie(CONFIG.cookiePrefix + 'session_id');
    const sessionTime = getCookie(CONFIG.cookiePrefix + 'session_time');
    
    // Check if session expired
    if (!sessionId || !sessionTime || (Date.now() - parseInt(sessionTime)) > CONFIG.sessionTimeout) {
      sessionId = generateId();
      setCookie(CONFIG.cookiePrefix + 'session_id', sessionId, CONFIG.sessionCookieExpiry);
      setCookie(CONFIG.cookiePrefix + 'session_time', Date.now().toString(), CONFIG.sessionCookieExpiry);
    } else {
      // Update session time
      setCookie(CONFIG.cookiePrefix + 'session_time', Date.now().toString(), CONFIG.sessionCookieExpiry);
    }
    
    return sessionId;
  }

  // Device detection
  function getDeviceInfo() {
    const ua = navigator.userAgent;
    const width = window.screen.width;
    const height = window.screen.height;
    
    let deviceType = 'desktop';
    if (/tablet|ipad|playbook|silk/i.test(ua)) {
      deviceType = 'tablet';
    } else if (/mobile|iphone|ipod|android|blackberry|opera|mini|windows\sce|palm|smartphone|iemobile/i.test(ua)) {
      deviceType = 'mobile';
    }

    // Browser detection
    let browser = 'unknown';
    let browserVersion = '';
    if (ua.indexOf('Firefox') > -1) {
      browser = 'Firefox';
      browserVersion = ua.match(/Firefox\/(\d+)/)?.[1] || '';
    } else if (ua.indexOf('Chrome') > -1 && ua.indexOf('Edg') === -1) {
      browser = 'Chrome';
      browserVersion = ua.match(/Chrome\/(\d+)/)?.[1] || '';
    } else if (ua.indexOf('Safari') > -1 && ua.indexOf('Chrome') === -1) {
      browser = 'Safari';
      browserVersion = ua.match(/Version\/(\d+)/)?.[1] || '';
    } else if (ua.indexOf('Edg') > -1) {
      browser = 'Edge';
      browserVersion = ua.match(/Edg\/(\d+)/)?.[1] || '';
    }

    // OS detection
    let os = 'unknown';
    let osVersion = '';
    if (ua.indexOf('Windows') > -1) {
      os = 'Windows';
      osVersion = ua.match(/Windows NT ([\d.]+)/)?.[1] || '';
    } else if (ua.indexOf('Mac') > -1) {
      os = 'macOS';
      osVersion = ua.match(/Mac OS X ([\d_]+)/)?.[1]?.replace(/_/g, '.') || '';
    } else if (ua.indexOf('Linux') > -1) {
      os = 'Linux';
    } else if (ua.indexOf('Android') > -1) {
      os = 'Android';
      osVersion = ua.match(/Android ([\d.]+)/)?.[1] || '';
    } else if (ua.indexOf('iOS') > -1 || ua.indexOf('iPhone') > -1 || ua.indexOf('iPad') > -1) {
      os = 'iOS';
      osVersion = ua.match(/OS ([\d_]+)/)?.[1]?.replace(/_/g, '.') || '';
    }

    return {
      deviceType,
      browser,
      browserVersion,
      os,
      osVersion,
      screenWidth: width,
      screenHeight: height,
    };
  }

  // Parse referrer
  function getReferrerInfo() {
    const referrer = document.referrer;
    if (!referrer) {
      return { referrer: null, referrerDomain: null };
    }
    
    try {
      const url = new URL(referrer);
      return {
        referrer: referrer,
        referrerDomain: url.hostname.replace('www.', ''),
      };
    } catch (e) {
      return { referrer: referrer, referrerDomain: null };
    }
  }

  // Parse UTM parameters
  function getUTMParams() {
    const params = new URLSearchParams(window.location.search);
    return {
      utm_source: params.get('utm_source'),
      utm_medium: params.get('utm_medium'),
      utm_campaign: params.get('utm_campaign'),
      utm_term: params.get('utm_term'),
      utm_content: params.get('utm_content'),
    };
  }

  function isAdminPath(pathname) {
    if (!pathname || typeof pathname !== 'string') return false;
    return pathname === '/admin' || pathname.startsWith('/admin/');
  }

  /**
   * Meta Pixel event_id + mirror — keep aligned with src/lib/tracking/facebook-event-id.ts
   */
  function buildFacebookEventId(eventName, seed) {
    var normalizedEvent = (eventName || 'event').toLowerCase().replace(/[^a-z0-9_]/g, '_');
    var normalizedSeed = (seed || '').trim();
    if (normalizedSeed) {
      return 'fb_' + normalizedEvent + '_' + normalizedSeed;
    }
    return 'fb_' + normalizedEvent + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10);
  }

  /**
   * Outbound event names. Internal event types (`product_view`, `checkout`, ...) stay as they are in
   * first-party analytics; Google and Meta only recognise their exact, case-sensitive standard
   * names. Keep in sync with src/lib/tracking/event-names.ts (event-names.test.ts enforces it).
   */
  function formConversionKind(formName) {
    if (typeof formName !== 'string') return null;
    var name = formName.trim().toLowerCase();
    if (name === 'contact') return 'lead';
    if (name.indexOf('newsletter') === 0) return 'newsletter';
    return null;
  }

  function ga4EventName(eventType, eventData) {
    switch (eventType) {
      case 'product_view':
        return 'view_item';
      case 'add_to_cart':
        return 'add_to_cart';
      case 'checkout':
        return 'begin_checkout';
      case 'purchase':
        return 'purchase';
      case 'form_submit':
        var kind = formConversionKind(eventData && eventData.form_name);
        if (kind === 'lead') return 'generate_lead';
        if (kind === 'newsletter') return 'newsletter_signup';
        return null;
      default:
        return null;
    }
  }

  function mapAnalyticsEventTypeToFacebookEventName(eventType, eventData) {
    switch (eventType) {
      case 'pageview':
        return 'PageView';
      case 'product_view':
        return 'ViewContent';
      case 'add_to_cart':
        return 'AddToCart';
      case 'checkout':
        return 'InitiateCheckout';
      case 'purchase':
        return 'Purchase';
      case 'form_submit':
        var kind = formConversionKind(eventData && eventData.form_name);
        if (kind === 'lead') return 'Lead';
        if (kind === 'newsletter') return 'CompleteRegistration';
        return null;
      default:
        return null;
    }
  }

  function mirrorFacebookPixel(eventType, eventData, eventId) {
    var fbName = mapAnalyticsEventTypeToFacebookEventName(eventType, eventData);
    if (!fbName || !eventId || typeof window.fbq !== 'function') return;

    var custom = {};
    if (fbName === 'PageView') {
      custom = {};
    } else if (fbName === 'Lead' || fbName === 'CompleteRegistration') {
      // Form name only: never send the submitted email or message to Meta.
      if (eventData.form_name) custom.content_name = String(eventData.form_name);
    } else if (fbName === 'ViewContent') {
      var viewId = eventData.content_id || eventData.product_id;
      if (viewId) {
        custom.content_ids = [String(viewId)];
        custom.content_type = eventData.content_type === 'product_group' ? 'product_group' : 'product';
      }
      if (eventData.product_name) custom.content_name = String(eventData.product_name);
      if (eventData.product_price != null && eventData.product_price !== '')
        custom.value = Number(eventData.product_price);
      custom.currency = 'USD';
    } else if (fbName === 'AddToCart') {
      var cartId = eventData.content_id || eventData.product_id;
      if (eventData.product_name) custom.content_name = String(eventData.product_name);
      var qty =
        eventData.product_quantity != null ? Number(eventData.product_quantity) : 1;
      var unit = eventData.product_price != null ? Number(eventData.product_price) : 0;
      custom.value = unit * (isNaN(qty) ? 1 : qty);
      if (cartId) {
        custom.content_ids = [String(cartId)];
        custom.content_type = 'product';
        custom.contents = [{ id: String(cartId), quantity: isNaN(qty) ? 1 : qty, item_price: unit }];
      }
      custom.currency = 'USD';
    } else if (fbName === 'InitiateCheckout') {
      if (eventData.cart_value != null) custom.value = Number(eventData.cart_value);
      var cartItems = eventData.cart_items;
      if (Array.isArray(cartItems)) {
        custom.num_items = cartItems.length;
        var checkoutContents = [];
        for (var ci = 0; ci < cartItems.length; ci++) {
          var lineId = lineContentId(cartItems[ci]);
          if (!lineId) continue;
          var lineQty = Number(cartItems[ci].quantity);
          checkoutContents.push({
            id: lineId,
            quantity: isNaN(lineQty) || lineQty < 1 ? 1 : lineQty,
            item_price: Number(cartItems[ci].price) || 0,
          });
        }
        if (checkoutContents.length) {
          custom.contents = checkoutContents;
          custom.content_ids = checkoutContents.map(function (c) { return c.id; });
          custom.content_type = 'product';
        }
      }
      custom.currency = 'USD';
    } else if (fbName === 'Purchase') {
      if (eventData.order_value != null) custom.value = Number(eventData.order_value);
      custom.currency =
        (eventData.order_currency && String(eventData.order_currency)) || 'USD';
    }

    window.fbq('track', fbName, custom, { eventID: eventId });
  }

  /**
   * GA4 via gtag (a G- measurement id in the tracking settings, where TrackingScripts defines
   * window.gtag, or an agency snippet installed through the admin custom-HTML setting).
   * gtag.js ignores plain dataLayer objects, so send GA4 recommended events directly.
   * Skipped when a GTM container is loaded (it consumes the dataLayer pushes; sending both would
   * double count). Keep in sync with src/lib/tracking/ga4.ts.
   */
  function pushToGtag(eventType, eventData) {
    if (typeof window.gtag !== 'function') return;
    var gtm = window.google_tag_manager;
    if (gtm) {
      for (var k in gtm) {
        if (Object.prototype.hasOwnProperty.call(gtm, k) && k.indexOf('GTM-') === 0) return;
      }
    }
    function itemsFromCart(cartItems) {
      var out = [];
      if (!Array.isArray(cartItems)) return out;
      for (var i = 0; i < cartItems.length; i++) {
        var id = lineContentId(cartItems[i]);
        if (!id) continue;
        var q = Number(cartItems[i].quantity);
        out.push({
          item_id: id,
          item_name: cartItems[i].name,
          price: Number(cartItems[i].price) || 0,
          quantity: isNaN(q) || q < 1 ? 1 : q,
        });
      }
      return out;
    }
    var gaName = ga4EventName(eventType, eventData);
    if (!gaName) return;
    if (gaName === 'view_item') {
      var viewId = eventData.content_id || eventData.product_id;
      if (!viewId) return;
      window.gtag('event', gaName, {
        currency: 'USD',
        value: Number(eventData.product_price) || 0,
        items: [{
          item_id: String(viewId),
          item_name: eventData.product_name,
          item_category: eventData.product_category,
          price: Number(eventData.product_price) || 0,
          quantity: 1,
        }],
      });
    } else if (gaName === 'add_to_cart') {
      var addId = eventData.content_id || eventData.product_id;
      if (!addId) return;
      var aq = Number(eventData.product_quantity);
      aq = isNaN(aq) || aq < 1 ? 1 : aq;
      var ap = Number(eventData.product_price) || 0;
      window.gtag('event', gaName, {
        currency: 'USD',
        value: ap * aq,
        items: [{ item_id: String(addId), item_name: eventData.product_name, price: ap, quantity: aq }],
      });
    } else if (gaName === 'begin_checkout') {
      window.gtag('event', gaName, {
        currency: 'USD',
        value: Number(eventData.cart_value) || 0,
        items: itemsFromCart(eventData.cart_items),
      });
    } else if (gaName === 'generate_lead' || gaName === 'newsletter_signup') {
      // Form name only: never send the submitted email or message to Google.
      window.gtag('event', gaName, { form_name: eventData.form_name });
    }
    // Purchases are sent from the checkout success page (trackPurchase) with the final order id.
  }

  // Push event to Google Tag Manager data layer
  function pushToGTM(eventName, eventData = {}) {
    if (typeof window !== 'undefined' && window.dataLayer) {
      // Format for GTM e-commerce tracking
      // The dataLayer event uses the GA4 standard name where one exists (view_item,
      // begin_checkout, generate_lead, ...); other events keep their internal name.
      let gtmData = {
        event: ga4EventName(eventName, eventData) || eventName,
        ...eventData
      };

      // Format e-commerce events for GTM
      if (eventName === 'product_view' && eventData.product_id) {
        gtmData.ecommerce = {
          currency: 'USD',
          value: eventData.product_price || 0,
          items: [{
            item_id: eventData.product_id,
            item_name: eventData.product_name,
            item_category: eventData.product_category,
            price: eventData.product_price || 0,
            quantity: 1
          }]
        };
      } else if (eventName === 'add_to_cart' && eventData.cart_items) {
        gtmData.ecommerce = {
          currency: 'USD',
          value: eventData.cart_value || 0,
          items: eventData.cart_items.map(item => ({
            item_id: item.id,
            item_name: item.name,
            price: item.price || 0,
            quantity: item.quantity || 1
          }))
        };
      } else if (eventName === 'checkout' && eventData.cart_items) {
        gtmData.ecommerce = {
          currency: 'USD',
          value: eventData.cart_value || 0,
          checkout_step: 1,
          items: eventData.cart_items.map(item => ({
            item_id: item.id,
            item_name: item.name,
            price: item.price || 0,
            quantity: item.quantity || 1
          }))
        };
        if (eventData.checkout_email) {
          gtmData.checkout_email = eventData.checkout_email;
        }
      } else if (eventName === 'cart_abandonment') {
        gtmData.ecommerce = {
          currency: 'USD',
          value: eventData.cart_value || 0,
          items: (eventData.cart_items || []).map(item => ({
            item_id: item.id,
            item_name: item.name,
            price: item.price || 0,
            quantity: item.quantity || 1
          }))
        };
        if (eventData.checkout_email) {
          gtmData.checkout_email = eventData.checkout_email;
        }
        if (eventData.abandoned_on_checkout_page) {
          gtmData.abandoned_on_checkout_page = true;
        }
      } else if (eventName === 'purchase' && eventData.order_id) {
        gtmData.ecommerce = {
          transaction_id: eventData.order_id,
          value: eventData.order_value || 0,
          currency: eventData.order_currency || 'USD',
          items: (eventData.cart_items || []).map(item => ({
            item_id: item.id,
            item_name: item.name,
            price: item.price || 0,
            quantity: item.quantity || 1
          }))
        };
      }

      window.dataLayer.push(gtmData);
    }
  }

  // --- Time on page (per pathname) + scroll milestones (first-party engagement) ---
  var engagementPath = null;
  var engagementPageStart = null;
  var scrollMilestoneSent = {};
  var suppressNextPagehideTrack = false;

  function flushTimeOnPreviousPage() {
    if (engagementPath == null || engagementPageStart == null) return;
    var seconds = Math.round((Date.now() - engagementPageStart) / 1000);
    if (seconds < 1 || seconds > 6 * 60 * 60) return;
    trackEvent('time_on_page', { seconds: seconds, page_path: engagementPath });
  }

  function maybeRecordScrollDepth() {
    if (!hasConsent() || engagementPath == null) return;
    var doc = document.documentElement;
    var total = doc.scrollHeight - window.innerHeight;
    var pct = total <= 0 ? 100 : Math.min(100, Math.round((window.scrollY / total) * 100));
    var path = window.location.pathname;
    [25, 50, 75, 100].forEach(function (milestone) {
      if (pct < milestone) return;
      var key = path + ':' + milestone;
      if (scrollMilestoneSent[key]) return;
      scrollMilestoneSent[key] = true;
      trackEvent('scroll_depth', { depth_percent: milestone, page_path: path });
    });
  }

  var scrollDepthScheduled = false;
  function scheduleScrollDepth() {
    if (scrollDepthScheduled) return;
    scrollDepthScheduled = true;
    requestAnimationFrame(function () {
      scrollDepthScheduled = false;
      maybeRecordScrollDepth();
    });
  }

  // Track event
  function trackEvent(eventType, eventData = {}) {
    if (!hasConsent()) {
      console.log('[Analytics] Tracking disabled - no consent');
      return;
    }

    const eventPath =
      eventData && typeof eventData.page_path === 'string'
        ? eventData.page_path
        : window.location.pathname;

    // Never track internal admin routes in first-party analytics.
    if (isAdminPath(eventPath)) {
      // Clear engagement state so scroll/time events don't leak into admin pages.
      engagementPath = null;
      engagementPageStart = null;
      scrollMilestoneSent = {};
      return;
    }

    if (eventType === 'pageview') {
      flushTimeOnPreviousPage();
    }

    const deviceInfo = getDeviceInfo();
    const referrerInfo = getReferrerInfo();
    const utmParams = getUTMParams();

    var fbMappedName = mapAnalyticsEventTypeToFacebookEventName(eventType, eventData);
    var metaEventId =
      typeof eventData.event_id === 'string' && eventData.event_id
        ? eventData.event_id
        : null;
    if (!metaEventId && fbMappedName) {
      metaEventId = buildFacebookEventId(fbMappedName);
    }

    const payload = {
      event_type: eventType,
      visitor_id: getVisitorId(),
      session_id: getSessionId(),
      page_path: window.location.pathname,
      page_title: document.title,
      page_referrer: referrerInfo.referrer,
      referrer_domain: referrerInfo.referrerDomain,
      ...utmParams,
      device_type: deviceInfo.deviceType,
      browser: deviceInfo.browser,
      browser_version: deviceInfo.browserVersion,
      os: deviceInfo.os,
      os_version: deviceInfo.osVersion,
      screen_width: deviceInfo.screenWidth,
      screen_height: deviceInfo.screenHeight,
      user_agent: navigator.userAgent,
      ...getMetaIdentifiers(),
      ...eventData,
    };

    if (metaEventId) {
      payload.event_id = metaEventId;
    }

    // Push to GTM data layer (if available)
    pushToGTM(eventType, eventData);
    pushToGtag(eventType, eventData);

    // Send to API (fire and forget)
    fetch(CONFIG.apiEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      keepalive: true, // Ensure request completes even if page unloads
    }).catch(err => {
      console.error('[Analytics] Tracking error:', err);
    });

    if (fbMappedName && metaEventId) {
      mirrorFacebookPixel(eventType, eventData, metaEventId);
    }

    if (eventType === 'pageview') {
      engagementPath = window.location.pathname;
      engagementPageStart = Date.now();
      scrollMilestoneSent = {};
    }
  }

  // Consent management
  function setConsent(given) {
    setCookie(CONFIG.cookiePrefix + 'consent', given ? 'true' : 'false', CONFIG.consentCookieExpiry);
    
    // Send consent to server
    fetch(CONFIG.consentEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        consent_given: given,
        visitor_id: getVisitorId(),
      }),
    }).catch(err => {
      console.error('[Analytics] Consent update error:', err);
    });

    // If consent given, track pageview
    if (given) {
      trackEvent('pageview');
    }
  }

  // Public API
  window.KaderBolyAnalytics = {
    track: trackEvent,
    setConsent: setConsent,
    hasConsent: hasConsent,
    
    // Convenience methods
    trackPageView: () => trackEvent('pageview'),
    trackProductView: (productData) => trackEvent('product_view', productData),
    trackAddToCart: (cartData) => trackEvent('add_to_cart', cartData),
    trackCheckout: (checkoutData) => trackEvent('checkout', checkoutData),
    trackPurchase: (orderData) => trackEvent('purchase', orderData),
    trackFormSubmit: (formData) => trackEvent('form_submit', formData),
    trackButtonClick: (buttonData) => trackEvent('button_click', buttonData),
    /** Manual scroll milestone (optional; scroll listener also records 25/50/75/100). */
    trackScrollDepth: function (depthPercent, pathOverride) {
      var p = pathOverride || window.location.pathname;
      trackEvent('scroll_depth', { depth_percent: depthPercent, page_path: p });
    },
  };

  // Auto-track pageview on load (if consent given)
  if (hasConsent()) {
    // Wait for page to fully load
    if (document.readyState === 'complete') {
      trackEvent('pageview');
    } else {
      window.addEventListener('load', () => {
        trackEvent('pageview');
      });
    }

    // Track page visibility changes (for session duration)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        // Page is hidden, session will timeout
      } else {
        // Page is visible again, update session
        getSessionId(); // This will refresh session time
      }
    });

    window.addEventListener('pagehide', function () {
      if (!hasConsent() || engagementPath == null || engagementPageStart == null) return;
      if (suppressNextPagehideTrack) {
        suppressNextPagehideTrack = false;
        return;
      }
      var seconds = Math.round((Date.now() - engagementPageStart) / 1000);
      if (seconds < 1) return;
      trackEvent('time_on_page', { seconds: seconds, page_path: engagementPath });
    });

    window.addEventListener('scroll', scheduleScrollDepth, { passive: true });

    document.addEventListener('click', function (e) {
      var link = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (link && link.getAttribute) {
        try {
          var href = link.getAttribute('href');
          if (href) {
            var next = new URL(href, window.location.origin);
            if (next.origin === window.location.origin && isAdminPath(next.pathname)) {
              suppressNextPagehideTrack = true;
            }
          }
        } catch (_) {}
      }

      if (!hasConsent() || !e.target || !e.target.closest) return;
      var el = e.target.closest('[data-analytics-button]');
      if (!el) return;
      var id = el.getAttribute('data-analytics-button');
      if (!id) return;
      var label = el.getAttribute('data-analytics-label');
      trackEvent('button_click', {
        button_id: id,
        label: label || undefined,
      });
    }, true);
  }

  // Track SPA navigation (for Next.js)
  if (typeof window !== 'undefined' && window.history) {
    const originalPushState = window.history.pushState;
    const originalReplaceState = window.history.replaceState;

    window.history.pushState = function(...args) {
      originalPushState.apply(window.history, args);
      if (hasConsent()) {
        setTimeout(() => trackEvent('pageview'), 100);
      }
    };

    window.history.replaceState = function(...args) {
      originalReplaceState.apply(window.history, args);
      if (hasConsent()) {
        setTimeout(() => trackEvent('pageview'), 100);
      }
    };

    // Listen for popstate (back/forward)
    window.addEventListener('popstate', () => {
      if (hasConsent()) {
        setTimeout(() => trackEvent('pageview'), 100);
      }
    });
  }
})();

