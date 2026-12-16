import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Slider,
  Button,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  SelectChangeEvent,
} from '@mui/material';
import { useGetMachineDataOptions } from '~/hooks/useGetMachineDataOptions';
import { useTheme } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { InfoOutlined } from '@mui/icons-material';
import { useRouter } from 'next/router';
import { toSnakeCase } from '~/utils/format';

interface MachineDataOptions {
  model_names: string[];
  temperatures: number[];
  prompt_name_tasks: Record<string, string[]>;
}

interface DynamicOptionsFormProps {
  onSubmit: (options: {
    modelName: string;
    promptName?: string;
    promptTask?: string;
    temperature?: number;
    exerciseId: string;
  }) => void;
  omitFields?: string[];
}

export default function DynamicOptionsForm({
  onSubmit,
  omitFields = [],
}: DynamicOptionsFormProps) {
  const { t } = useTranslation();
  const [options, setOptions] = useState<MachineDataOptions | null>(null);
  const [selectedModelName, setSelectedModelName] = useState<string>('');
  const [selectedPromptName, setSelectedPromptName] = useState<string>('');
  const [selectedPromptTask, setSelectedPromptTask] = useState<string>('');
  const [selectedTemperature, setSelectedTemperature] = useState<number>(0.5);
  const [progressMode, setProgressMode] = useState<boolean>(false);
  const [progressStatus, setProgressStatus] = useState<string[]>([]);
  const { getMachineDataOptions, loading } = useGetMachineDataOptions();
  const theme = useTheme();
  const router = useRouter();
  const exerciseId = router.asPath.split('/').pop() || '';

  useEffect(() => {
    const fetchOptions = async () => {
      if (options) return;
      const data = await getMachineDataOptions();
      if (data) {
        setOptions(data);
        setSelectedModelName(data.model_names[0]);
        const defaultPromptName = Object.keys(data.prompt_name_tasks)[0];
        setSelectedPromptName(defaultPromptName);
        setSelectedPromptTask(data.prompt_name_tasks[defaultPromptName][0]);
      }
    };

    fetchOptions();
  }, [getMachineDataOptions, options]);

  const handlePromptNameChange = (event: SelectChangeEvent<string>) => {
    const newPromptName = event.target.value;
    setSelectedPromptName(newPromptName);
    setSelectedPromptTask(options?.prompt_name_tasks[newPromptName][0] || '');
  };

  const handlePromptTaskChange = (event: SelectChangeEvent<string>) => {
    setSelectedPromptTask(event.target.value);
  };

  const simulateProgress = async () => {
    const statusUpdates = [
      t('dynamic_options_form.progress_step_1', {
        modelName: selectedModelName,
      }),
      t('dynamic_options_form.progress_step_2', {
        modelName: selectedModelName,
      }),
      t('dynamic_options_form.progress_step_3', {
        modelName: selectedModelName,
      }),
      t('dynamic_options_form.progress_step_4'),
    ];

    for (let i = 0; i < statusUpdates.length; i++) {
      const delay = Math.floor(Math.random() * (3000 - 1500 + 1)) + 1500;
      await new Promise((resolve) => setTimeout(resolve, delay));
      setProgressStatus((prev) => [...prev, statusUpdates[i]]);
    }

    setProgressMode(false);
    onSubmit({
      modelName: selectedModelName,
      ...(omitFields.includes('promptName')
        ? {}
        : { promptName: selectedPromptName }),
      ...(omitFields.includes('promptTask')
        ? {}
        : { promptTask: selectedPromptTask }),
      ...(omitFields.includes('temperature')
        ? {}
        : { temperature: selectedTemperature }),
      exerciseId,
    });
  };

  if (progressMode) {
    return (
      <Box
        display='flex'
        flexDirection='column'
        textAlign='left'
        mt={5}
        sx={{
          maxWidth: theme.additions.layout.formMaxWidth,
          mx: 'auto',
          px: 2,
        }}
      >
        <Box display='flex' alignItems='center' mb={2}>
          <CircularProgress size={20} sx={{ mr: 2 }} />
          <Typography variant='body1'>
            {t('dynamic_options_form.progress_message')}
          </Typography>
        </Box>
        <Box>
          {progressStatus.map((status, index) => (
            <Typography
              key={index}
              variant='body2'
              gutterBottom
              sx={{
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <>
                <InfoOutlined sx={{ mr: 1 }} />
                <span>{status}</span>
              </>
            </Typography>
          ))}
        </Box>
      </Box>
    );
  }

  if (loading && !options) {
    return (
      <Box
        display='flex'
        justifyContent='center'
        alignItems='center'
        height='50vh'
      >
        <CircularProgress />
      </Box>
    );
  }

  const getMenuItem = (value: string, descriptionKey: string) => (
    <MenuItem key={value} value={value}>
      <Box display='flex' flexDirection='column'>
        <Typography variant='body1'>{value}</Typography>
        <Typography
          variant='body2'
          color='text.secondary'
          sx={{ whiteSpace: 'normal' }}
        >
          {t(descriptionKey)}
        </Typography>
      </Box>
    </MenuItem>
  );

  return (
    <Box
      component='form'
      onSubmit={(e) => {
        e.preventDefault();
        setProgressStatus([]);
        setProgressMode(true);
        simulateProgress();
      }}
      sx={{ maxWidth: theme.additions.layout.formMaxWidth, mx: 'auto' }}
      textAlign='left'
    >
      <Box sx={{ mb: 3 }}>
        <Typography variant='h6' gutterBottom>
          {t('dynamic_options_form.select_model_heading')}
        </Typography>
        <Typography variant='body1' color='text.secondary'>
          {t('dynamic_options_form.select_model_description')}
        </Typography>
      </Box>

      <FormControl fullWidth margin='normal'>
        <InputLabel>{t('dynamic_options_form.model_name_label')}</InputLabel>
        <Select
          value={selectedModelName || ''}
          onChange={(e: SelectChangeEvent<string>) =>
            setSelectedModelName(e.target.value)
          }
          label={t('dynamic_options_form.model_name_label')}
          renderValue={(selected) => selected} // Show only the value
        >
          {options?.model_names.map((modelName) =>
            getMenuItem(
              modelName,
              `dynamic_options_form.model_name_descriptions.${toSnakeCase(modelName)}`
            )
          )}
        </Select>
      </FormControl>

      {!omitFields.includes('promptName') && (
        <FormControl fullWidth margin='normal'>
          <InputLabel>{t('dynamic_options_form.prompt_name_label')}</InputLabel>
          <Select
            value={selectedPromptName || ''}
            onChange={handlePromptNameChange}
            label={t('dynamic_options_form.prompt_name_label')}
            renderValue={(selected) => selected} // Show only the value
          >
            {options &&
              Object.keys(options.prompt_name_tasks).map((promptName) =>
                getMenuItem(
                  promptName,
                  `dynamic_options_form.prompt_name_descriptions.${toSnakeCase(promptName)}`
                )
              )}
          </Select>
        </FormControl>
      )}

      {!omitFields.includes('promptTask') && (
        <FormControl fullWidth margin='normal'>
          <InputLabel>{t('dynamic_options_form.prompt_task_label')}</InputLabel>
          <Select
            value={selectedPromptTask || ''}
            onChange={handlePromptTaskChange}
            label={t('dynamic_options_form.prompt_task_label')}
            renderValue={(selected) => selected} // Show only the value
          >
            {selectedPromptName &&
              options?.prompt_name_tasks[selectedPromptName].map((promptTask) =>
                getMenuItem(
                  promptTask,
                  `dynamic_options_form.prompt_task_descriptions.${toSnakeCase(selectedPromptName)}_${toSnakeCase(promptTask)}`
                )
              )}
          </Select>
        </FormControl>
      )}

      {!omitFields.includes('temperature') && (
        <>
          <Typography variant='h6' gutterBottom>
            {t('dynamic_options_form.temperature_label')}
          </Typography>
          <Typography variant='body2' color='text.secondary' gutterBottom>
            {t('dynamic_options_form.temperature_description')}
          </Typography>
          <Slider
            value={selectedTemperature}
            onChange={(e, newValue) => {
              if (newValue === 0) {
                setSelectedTemperature(0.1);
              } else {
                setSelectedTemperature(newValue as number);
              }
            }}
            step={0.1}
            min={0}
            max={1}
            valueLabelDisplay='auto'
            marks={[
              { value: 0, label: '0' },
              { value: 0.1, label: '0.1' },
              { value: 0.3, label: '0.3' },
              { value: 0.5, label: '0.5' },
              { value: 0.7, label: '0.7' },
              { value: 0.9, label: '0.9' },
              { value: 1, label: '1.0' },
            ]}
            sx={{
              width: '100%',
              maxWidth: '100%',
              '& .MuiSlider-thumb': {
                pointerEvents: 'auto',
              },
            }}
          />
        </>
      )}

      <Button
        type='submit'
        variant='contained'
        color='primary'
        fullWidth
        sx={{ marginTop: '16px' }}
      >
        {t('dynamic_options_form.submit_button')}
      </Button>
    </Box>
  );
}
