import React from 'react';
import StorlerLoader from './StorlerLoader';

const LoadingSpinner = ({ size = 'large', message = 'Loading…', style }) => {
  return (
    <StorlerLoader
      compact={size === 'small'}
      fullScreen={size !== 'small'}
      message={message}
      style={style}
    />
  );
};

export default LoadingSpinner;
