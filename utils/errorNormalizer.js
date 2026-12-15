// utils/errorNormalizer.js
// Centralized error normalization for Storler Mobile.
// Converts Axios/backend/network errors into safe, user-friendly messages and categories.

export const SUBSCRIPTION_ERROR_CODES = new Set([
  'FEATURE_NOT_INCLUDED',
  'FEATURE_NOT_AVAILABLE',
  'LIMIT_EXCEEDED',
  'QUOTA_EXCEEDED',
  'SUBSCRIPTION_EXPIRED',
  'SUBSCRIPTION_INACTIVE',
  'NO_SUBSCRIPTION',
  'PLAN_UPGRADE_REQUIRED',
]);

export const RBAC_ERROR_CODES = new Set([
  'MISSING_PERMISSION',
  'STORE_ACCESS_DENIED',
  'BUSINESS_ACCESS_DENIED',
  'INVALID_PLATFORM_ROLE',
]);

const TECHNICAL_PATTERNS = [
  /request failed with status code/i,
  /network error/i,
  /timeout of \d+ms exceeded/i,
  /ECONNREFUSED|ENOTFOUND|ETIMEDOUT|ERR_NETWORK|ECONNABORTED/i,
  /E11000\s+duplicate\s+key/i,
  /Cast to ObjectId/i,
  /Cannot read propert(y|ies)/i,
  /TypeError:|ReferenceError:|SyntaxError:/i,
  /MongoServerError|MongooseError/i,
  /buffering timed out/i,
];

function isTechnicalMessage(msg) {
  if (!msg || typeof msg !== 'string') return true;
  return TECHNICAL_PATTERNS.some((re) => re.test(msg));
}

export function isUpgradeHandled(err) {
  return Boolean(err?.handledByUpgradeModal);
}

/**
 * Normalize any error into a consistent, user-safe structure.
 */
export function normalizeError(err, fallbackMessage = 'Something went wrong. Please try again.') {
  const status = err?.response?.status ?? err?.statusCode ?? null;
  const data = err?.response?.data || {};
  const rawCode = String(data.code || data.error || err?.code || '').toUpperCase();
  const requestId = data.requestId || err?.response?.headers?.['x-request-id'] || null;
  const rawMsg =
    typeof data.message === 'string' && data.message.trim()
      ? data.message.trim()
      : typeof err?.message === 'string'
      ? err.message.trim()
      : '';

  // Network / Offline / Timeout
  if (!err?.response && (err?.code === 'ECONNABORTED' || err?.code === 'ERR_NETWORK' || /network|timeout/i.test(rawMsg))) {
    const isTimeout = err?.code === 'ECONNABORTED' || /timeout/i.test(rawMsg);
    return {
      category: 'NETWORK',
      code: isTimeout ? 'REQUEST_TIMEOUT' : 'NETWORK_ERROR',
      status: null,
      title: isTimeout ? 'Connection Timed Out' : 'No Internet Connection',
      userMessage: isTimeout
        ? 'The request took too long to complete. Please check your connection and try again.'
        : 'We couldn’t connect to Storler. Please check your internet connection and try again.',
      fieldErrors: null,
      upgradeMeta: null,
      isRetryable: true,
      isSubscriptionError: false,
      handledByUpgradeModal: false,
      requestId,
    };
  }

  // Subscription restrictions (never conflate with RBAC)
  if (
    status === 402 ||
    SUBSCRIPTION_ERROR_CODES.has(rawCode) ||
    data.category === 'SUBSCRIPTION'
  ) {
    const details = data.details || {};
    const userMessage = !isTechnicalMessage(rawMsg)
      ? rawMsg
      : rawCode === 'LIMIT_EXCEEDED' || rawCode === 'QUOTA_EXCEEDED'
      ? "You've reached the limit on your current plan. Upgrade to unlock more capacity."
      : rawCode === 'SUBSCRIPTION_EXPIRED' || rawCode === 'SUBSCRIPTION_INACTIVE'
      ? 'Your subscription is inactive. Please renew or upgrade your plan to continue.'
      : 'This feature requires a higher subscription plan. Upgrade to unlock it.';

    return {
      category: 'SUBSCRIPTION',
      code: rawCode || 'PLAN_UPGRADE_REQUIRED',
      status: status || 403,
      title:
        rawCode === 'LIMIT_EXCEEDED' || rawCode === 'QUOTA_EXCEEDED'
          ? 'Plan Limit Reached'
          : rawCode === 'SUBSCRIPTION_EXPIRED' || rawCode === 'SUBSCRIPTION_INACTIVE'
          ? 'Subscription Inactive'
          : 'Upgrade Required',
      userMessage,
      fieldErrors: null,
      upgradeMeta: {
        code: rawCode || 'PLAN_UPGRADE_REQUIRED',
        featureKey: details.featureKey || data.feature || null,
        featureLabel: details.featureLabel || null,
        limitKey: details.limitKey || null,
        limitLabel: details.limitLabel || null,
        currentPlan: details.currentPlan || data.currentPlan || null,
        requiredPlan: details.requiredPlan || data.requiredPlan || null,
        current: details.currentUsage ?? data.current ?? null,
        limit: details.limit ?? data.limit ?? null,
        readOnlyMode: Boolean(details.readOnlyMode),
      },
      isRetryable: false,
      isSubscriptionError: true,
      handledByUpgradeModal: Boolean(err?.handledByUpgradeModal),
      requestId,
    };
  }

  // Authentication
  if (status === 401) {
    return {
      category: 'AUTH',
      code: rawCode || 'UNAUTHORIZED',
      status: 401,
      title: 'Session Expired',
      userMessage: !isTechnicalMessage(rawMsg)
        ? rawMsg
        : 'Your session has expired. Please sign in again to continue.',
      fieldErrors: null,
      upgradeMeta: null,
      isRetryable: false,
      isSubscriptionError: false,
      handledByUpgradeModal: false,
      requestId,
    };
  }

  // RBAC / Authorization (403 non-subscription)
  if (status === 403 || RBAC_ERROR_CODES.has(rawCode) || data.category === 'AUTHORIZATION') {
    return {
      category: 'AUTHORIZATION',
      code: rawCode || 'MISSING_PERMISSION',
      status: 403,
      title: 'Access Restricted',
      userMessage: !isTechnicalMessage(rawMsg)
        ? rawMsg
        : "You don't have permission to perform this action. Contact your business administrator if you need access.",
      fieldErrors: null,
      upgradeMeta: null,
      isRetryable: false,
      isSubscriptionError: false,
      handledByUpgradeModal: false,
      requestId,
    };
  }

  // Validation / Duplicate
  if (status === 400 || status === 409 || status === 422) {
    const isDup = status === 409 || rawCode === 'DUPLICATE_ENTRY' || /E11000|already exists/i.test(rawMsg);
    return {
      category: 'VALIDATION',
      code: rawCode || (isDup ? 'DUPLICATE_ENTRY' : 'VALIDATION_ERROR'),
      status,
      title: isDup ? 'Already Exists' : 'Check Your Input',
      userMessage: !isTechnicalMessage(rawMsg)
        ? rawMsg
        : isDup
        ? 'A matching record already exists. Please check your entry and try again.'
        : 'Please review the entered information and try again.',
      fieldErrors: data.fieldErrors || null,
      upgradeMeta: null,
      isRetryable: false,
      isSubscriptionError: false,
      handledByUpgradeModal: false,
      requestId,
    };
  }

  // Rate limit
  if (status === 429) {
    return {
      category: 'RATE_LIMIT',
      code: 'RATE_LIMIT_EXCEEDED',
      status: 429,
      title: 'Too Many Requests',
      userMessage: 'Please wait a moment before trying again.',
      fieldErrors: null,
      upgradeMeta: null,
      isRetryable: true,
      isSubscriptionError: false,
      handledByUpgradeModal: false,
      requestId,
    };
  }

  // Server / System error
  if (status >= 500) {
    return {
      category: 'SYSTEM',
      code: rawCode || 'SERVER_ERROR',
      status,
      title: 'Service Temporarily Unavailable',
      userMessage: 'Storler is temporarily unable to complete this request. Please try again shortly.',
      fieldErrors: null,
      upgradeMeta: null,
      isRetryable: true,
      isSubscriptionError: false,
      handledByUpgradeModal: false,
      requestId,
    };
  }

  return {
    category: 'BUSINESS_LOGIC',
    code: rawCode || 'UNKNOWN_ERROR',
    status,
    title: 'Unable to Complete Action',
    userMessage: !isTechnicalMessage(rawMsg) ? rawMsg : fallbackMessage,
    fieldErrors: data.fieldErrors || null,
    upgradeMeta: null,
    isRetryable: true,
    isSubscriptionError: false,
    handledByUpgradeModal: false,
    requestId,
  };
}

export function getUserFriendlyErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  return normalizeError(err, fallback).userMessage;
}

export default normalizeError;
