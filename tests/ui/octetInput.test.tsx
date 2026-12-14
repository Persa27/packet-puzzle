// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OctetInput } from '../../src/ui/OctetInput';

afterEach(cleanup);

function setup(texts = ['192', '168', '', '']) {
  const onChange = vi.fn();
  render(<OctetInput label="PC2 の IP アドレス" texts={texts} editable={[false, false, true, true]} onChange={onChange} onPaste={vi.fn()} />);
  return { onChange, box: (n: number) => screen.getByLabelText(`PC2 の IP アドレス 第${n}オクテット`) as HTMLInputElement };
}

describe('OctetInput on a phone keyboard', () => {
  it('asks for a keyboard that has a dot key', () => {
    const { box } = setup();
    expect(box(3).inputMode).toBe('decimal');
    expect(box(3).getAttribute('enterkeyhint')).toBe('next');
  });

  it('moves on to the next box with Enter, so a one-digit number needs no extra tap', async () => {
    const { box } = setup(['192', '168', '1', '']);
    await userEvent.click(box(3));
    await userEvent.keyboard('{Enter}');
    expect(document.activeElement).toBe(box(4));
  });
});
