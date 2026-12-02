import React, { useState } from 'react';
import { Plus, Trash2, Save } from 'lucide-react';
import { PageHead, Images } from './catalog';
import { Modal } from './operations';
import {
  api,
  Field,
  State,
  Empty,
  Status,
  money,
  paise,
  date,
  useLoad,
} from './shared';
export const policyNames = {
  privacy: 'Privacy policy',
  terms: 'Terms & conditions',
  shipping: 'Shipping & delivery',
  returns: 'Return & replacement',
  refunds: 'Refund policy',
  cancellation: 'Cancellation policy',
  food: 'Food & allergen information',
  cookies: 'Cookie & storage policy',
};
export const blank = {
  code: '',
  type: 'percent',
  value: '',
  minimum: 0,
  maximum: 0,
  limit: 0,
  active: true,
  start: '',
  end: '',
};
