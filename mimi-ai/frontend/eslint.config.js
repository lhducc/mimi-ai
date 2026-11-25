import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist', 'node_modules'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      ...tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'alert', message: 'Dùng toast/thông báo MiMi trong giao diện.' },
        { name: 'confirm', message: 'Dùng dialog xác nhận theo nhận diện MiMi.' },
        { name: 'prompt', message: 'Dùng biểu mẫu MiMi thay hộp nhập của trình duyệt.' },
      ],
      'no-restricted-properties': [
        'error',
        ...['window', 'globalThis'].flatMap((object) =>
          ['alert', 'confirm', 'prompt'].map((property) => ({
            object,
            property,
            message: 'Dùng phản hồi/dialog MiMi thay hộp thoại trình duyệt.',
          })),
        ),
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/shared/ui/Form.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'JSXOpeningElement[name.name="form"]',
          message:
            'Dùng Form từ shared/ui/Form để kiểm tra dữ liệu và hiển thị lỗi theo nhận diện MiMi.',
        },
        {
          selector: 'CallExpression[callee.property.name="reportValidity"]',
          message: 'Không mở tooltip validation trình duyệt; dùng Form/FieldError của MiMi.',
        },
        {
          selector: 'JSXOpeningElement[name.name=/^[a-z]/] > JSXAttribute[name.name="title"]',
          message:
            'Dùng lời nhắc trực tiếp hoặc tooltip MiMi có hỗ trợ bàn phím, không dùng tooltip title mặc định.',
        },
      ],
    },
  },
)
