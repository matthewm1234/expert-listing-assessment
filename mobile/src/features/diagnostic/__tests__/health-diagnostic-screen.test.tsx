import { fireEvent, render } from '@testing-library/react-native';
import { HealthDiagnosticView } from '../health-diagnostic-screen';

describe('HealthDiagnosticView', () => {
  it('shows a successful end-to-end readiness result', async () => {
    const view = await render(
      <HealthDiagnosticView
        state="success"
        timestamp="2026-07-20T15:00:00.000Z"
        onRetry={jest.fn()}
      />,
    );

    expect(view.getByText('API and database connected')).toBeTruthy();
    expect(view.getByText(/Express reached PostgreSQL successfully/)).toBeTruthy();

    await view.unmount();
  });

  it('shows a recoverable error and triggers retry', async () => {
    const onRetry = jest.fn();
    const view = await render(
      <HealthDiagnosticView
        state="error"
        errorMessage="The demo server may be waking up."
        onRetry={onRetry}
      />,
    );

    expect(view.getByText('Unable to verify the foundation')).toBeTruthy();
    expect(view.getByText('The demo server may be waking up.')).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: /retry/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    await view.unmount();
  });
});
