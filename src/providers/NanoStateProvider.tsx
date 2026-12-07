'use client';

import type { ReactNode } from 'react';
import { createGovernor } from '@nanostate/react';
import { menuGovernor } from '@/governors/menu/menu.governor';

const menu = createGovernor(menuGovernor);
export const useMenuGovernor = menu.useGovernor;

export default function NanoStateProvider({children}:{children:ReactNode}) {
  return <menu.Provider>{children}</menu.Provider>;
}
