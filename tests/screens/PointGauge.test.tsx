import { render, screen } from '@testing-library/react';
import { PointGauge } from '../../src/components/PointGauge';

describe('PointGauge', () => {
  it('いまのポイントと、20までの進み具合を表示する', () => {
    render(<PointGauge points={13} />);
    expect(screen.getByText('いま 13ポイント')).toBeInTheDocument();
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '13');
    expect(bar).toHaveAttribute('aria-valuemax', '20');
  });

  it('20以上なら満タン表示', () => {
    render(<PointGauge points={27} />);
    expect(screen.getByText('いま 27ポイント')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '20');
  });
});
