let ioInstance = null;

function initQueueSocket(io) {
  ioInstance = io;

  io.on('connection', (socket) => {
    socket.on('join:tv', () => socket.join('room:tv'));
    socket.on('join:admin', () => socket.join('room:admin'));
    socket.on('join:doctor', (doctorId) => doctorId && socket.join(`room:doctor:${doctorId}`));
    socket.on('join:patient', (queueId) => queueId && socket.join(`room:queue:${queueId}`));
  });
}

function emitQueueCalled(queueData) {
  if (!ioInstance) return;

  const payload = {
    queueId: queueData.id,
    ticketNumber: queueData.ticketNumber,
    patientName: queueData.patient?.name || 'Pasien',
    polyclinicName: queueData.polyclinic?.name || 'Poliklinik',
    polyclinicCode: queueData.polyclinic?.code || 'A',
    roomNumber: queueData.doctor?.roomNumber || 'Ruang Dokter',
    doctorName: queueData.doctor?.user?.name || 'Dokter Pemeriksa',
    callCount: queueData.callCount,
    calledTime: queueData.calledTime || new Date(),
    speechText: `Nomor antrean ${queueData.ticketNumber}, silakan menuju ${queueData.polyclinic?.name}, ${queueData.doctor?.roomNumber}.`,
  };

  ioInstance.to('room:tv').emit('queue:called', payload);
  ioInstance.to(`room:queue:${queueData.id}`).emit('queue:called', payload);
  ioInstance.to('room:admin').emit('queue:updated', payload);
  if (queueData.doctorId) {
    ioInstance.to(`room:doctor:${queueData.doctorId}`).emit('queue:updated', payload);
  }
}

function emitQueueUpdate(queueData, action = 'UPDATE') {
  if (!ioInstance) return;

  const payload = { action, queue: queueData, timestamp: new Date() };

  ioInstance.emit('queue:status_changed', payload);
  ioInstance.to('room:tv').emit('tv:refresh');
  ioInstance.to('room:admin').emit('queue:updated', payload);
  if (queueData.id) {
    ioInstance.to(`room:queue:${queueData.id}`).emit('queue:my_status_changed', queueData);
  }
  if (queueData.doctorId) {
    ioInstance.to(`room:doctor:${queueData.doctorId}`).emit('queue:updated', payload);
  }
}

module.exports = {
  initQueueSocket,
  emitQueueCalled,
  emitQueueUpdate,
};
