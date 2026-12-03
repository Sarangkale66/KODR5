import { createRoot } from 'react-dom/client'
import './index.css'
//  react-router
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";

import AuthLayout from './layout/auth.layout.jsx';
import AppLayout from './layout/app.layout.jsx';
import LoginGoogleScreen from './pages/LoginGoogleScreen.jsx';
import ChatApp from './pages/ChatApp.jsx';
// tanstack
import { QueryClientProvider } from '@tanstack/react-query';
import queryClient from './utils/queryClient.jsx';

// react-redux
import { Provider } from 'react-redux';
import { store } from './utils/store.js';



const router = createBrowserRouter([
  {
    path: "/",
    element: <AuthLayout/>,
    children:[{
      index: true,
      element: <LoginGoogleScreen/>
    }]
  },
  {
    path: "/app",
    // parent 
    element: <AppLayout/>,
    children:[{
      index: true,
      element: <ChatApp/>
    }]
  },
]);

createRoot(document.getElementById('root')).render(
  <QueryClientProvider client={queryClient}>
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  </QueryClientProvider>
)
