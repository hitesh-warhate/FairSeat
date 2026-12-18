// k6 load test: payment-chaos. See tests/load/README.md for the pass criteria.
import http from 'k6/http';
import { check } from 'k6';

const API_URL = __ENV.API_URL || 'http://127.0.0.1:4000/v1';

export const options = {
  scenarios: {
    duplicate_webhooks: {
      executor: 'shared-iterations',
      vus: 20,
      iterations: 100,
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<300'],
  },
};

export default function () {
  const payload = JSON.stringify({
    event: 'payment.captured',
    payload: { payment: { entity: { id: 'pay_chaos_001', order_id: 'order_chaos_001' } } },
  });
  const res = http.post(`${API_URL}/payments/webhooks/razorpay`, payload, {
    headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': 'invalid-test-sig' },
  });
  check(res, {
    'rejects unauthenticated webhook without 5xx': (r) => r.status >= 400 && r.status < 500,
  });
}
