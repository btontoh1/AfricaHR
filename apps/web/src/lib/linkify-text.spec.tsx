import { render, screen } from '@testing-library/react';
import { linkifyText } from './linkify-text';

describe('linkifyText', () => {
  it('turns a URL embedded in plain text into a clickable link', () => {
    render(<div>{linkifyText('Pay it here: https://checkout.paystack.com/jnzyp8ls6o4jlje')}</div>);

    const link = screen.getByRole('link', { name: 'https://checkout.paystack.com/jnzyp8ls6o4jlje' });
    expect(link).toHaveAttribute('href', 'https://checkout.paystack.com/jnzyp8ls6o4jlje');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByText('Pay it here:', { exact: false })).toBeInTheDocument();
  });

  it('links every URL when a body contains more than one', () => {
    render(<div>{linkifyText('First http://a.example/1 then https://b.example/2')}</div>);

    expect(screen.getByRole('link', { name: 'http://a.example/1' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'https://b.example/2' })).toBeInTheDocument();
  });

  it('leaves plain text with no URL untouched', () => {
    render(<div>{linkifyText('Contact support@parothr.com to arrange payment.')}</div>);

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText('Contact support@parothr.com to arrange payment.')).toBeInTheDocument();
  });
});
